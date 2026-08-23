<?php
/**
 * Booking domain logic — PHP port of the SECURITY DEFINER RPCs in
 * supabase/migrations/0001_init.sql + 0003_booking_holds.sql
 * (get_available_slots, create_appointment_hold, confirm_appointment_hold,
 * release_appointment_hold, release_expired_holds, create_public_appointment,
 * get_staff_report). Shared here since several of the RPC endpoints need
 * the same slot/conflict-checking logic.
 *
 * All DATETIME columns are stored as UTC. The salon operates in a single
 * fixed timezone (Europe/Istanbul, UTC+3 year-round since Turkey abolished
 * DST in 2016) — working_hours/break_times are wall-clock times in that
 * zone, so a visitor's chosen calendar date + those wall-clock times need
 * converting to UTC before touching the appointments table, and back again
 * only implicitly (everything stored/compared is already UTC).
 */

require_once __DIR__ . '/db.php';

function istanbul_tz(): DateTimeZone {
    return new DateTimeZone('Europe/Istanbul');
}

/** "YYYY-MM-DD" + "HH:MM:SS" (both wall-clock in Europe/Istanbul) -> UTC DateTime. */
function local_datetime(string $date, string $time): DateTime {
    $dt = DateTime::createFromFormat('Y-m-d H:i:s', "$date $time", istanbul_tz());
    $dt->setTimezone(new DateTimeZone('UTC'));
    return $dt;
}

/** MySQL DATETIME string (UTC) -> ISO 8601 UTC string, matching what supabase-js's timestamptz serialization looked like to the frontend. */
function to_iso(DateTime $dt): string {
    $c = clone $dt;
    $c->setTimezone(new DateTimeZone('UTC'));
    return $c->format('Y-m-d\TH:i:s\Z');
}

function to_mysql(DateTime $dt): string {
    $c = clone $dt;
    $c->setTimezone(new DateTimeZone('UTC'));
    return $c->format('Y-m-d H:i:s');
}

/** 0 (Sunday) .. 6 (Saturday), matching Postgres extract(dow from date) and this schema's weekday convention. */
function weekday_of(string $date): int {
    // 'w' in PHP's date format is already 0=Sunday..6=Saturday.
    $dt = DateTime::createFromFormat('Y-m-d', $date, istanbul_tz());
    return (int) $dt->format('w');
}

/** Sums price/duration for the given (active) service ids. Returns [totalPrice, totalDuration, rows]. */
function sum_services(PDO $pdo, array $serviceIds): array {
    if (empty($serviceIds)) {
        return [0.0, 0, []];
    }
    $placeholders = implode(',', array_fill(0, count($serviceIds), '?'));
    $stmt = $pdo->prepare("SELECT id, name, price, duration_minutes FROM services WHERE id IN ($placeholders) AND is_active = 1");
    $stmt->execute($serviceIds);
    $rows = $stmt->fetchAll();
    $totalPrice = 0.0;
    $totalDuration = 0;
    foreach ($rows as $r) {
        $totalPrice += (float) $r['price'];
        $totalDuration += (int) $r['duration_minutes'];
    }
    return [$totalPrice, $totalDuration, $rows];
}

/**
 * True if [startAt, endAt) (UTC DateTime) conflicts with an existing
 * appointment (excluding cancelled/no_show and expired unconfirmed holds)
 * or a blocked_times row for this staff member (or a salon-wide block).
 * $excludeAppointmentId lets confirm_appointment_hold check against every
 * OTHER row without tripping over its own hold.
 */
function has_conflict(PDO $pdo, string $staffId, DateTime $startAt, DateTime $endAt, ?string $excludeAppointmentId = null): bool {
    $startSql = to_mysql($startAt);
    $endSql = to_mysql($endAt);

    $apptSql = 'SELECT 1 FROM appointments
        WHERE staff_id = ? AND status NOT IN ("cancelled", "no_show")
          AND (hold_expires_at IS NULL OR hold_expires_at > UTC_TIMESTAMP())
          AND ? < end_at AND ? > start_at';
    $apptParams = [$staffId, $startSql, $endSql];
    if ($excludeAppointmentId !== null) {
        $apptSql .= ' AND id <> ?';
        $apptParams[] = $excludeAppointmentId;
    }
    $apptSql .= ' LIMIT 1';
    $stmt = $pdo->prepare($apptSql);
    $stmt->execute($apptParams);
    if ($stmt->fetch()) {
        return true;
    }

    $stmt = $pdo->prepare(
        'SELECT 1 FROM blocked_times
         WHERE (staff_id = ? OR staff_id IS NULL) AND ? < end_at AND ? > start_at LIMIT 1'
    );
    $stmt->execute([$staffId, $startSql, $endSql]);
    return (bool) $stmt->fetch();
}

/**
 * Free start-times (ISO 8601 UTC strings) for one staff member on one
 * calendar date, for a given total duration — honours working hours,
 * breaks, blocked times, and existing appointments. Mirrors
 * get_available_slots() exactly (including the 15-minute step default).
 */
function compute_available_slots(PDO $pdo, string $staffId, string $date, int $durationMinutes, int $stepMinutes = 15): array {
    $weekday = weekday_of($date);
    $stmt = $pdo->prepare('SELECT is_closed, start_time, end_time FROM working_hours WHERE staff_id = ? AND weekday = ?');
    $stmt->execute([$staffId, $weekday]);
    $wh = $stmt->fetch();

    if (!$wh || $wh['is_closed'] || $wh['start_time'] === null || $wh['end_time'] === null) {
        return [];
    }

    $stmt = $pdo->prepare('SELECT start_time, end_time FROM break_times WHERE staff_id = ? AND weekday = ?');
    $stmt->execute([$staffId, $weekday]);
    $breaks = $stmt->fetchAll();

    $slots = [];
    $cursor = $wh['start_time']; // "HH:MM:SS" string, wall-clock Istanbul time.
    $dayEnd = $wh['end_time'];

    while (add_minutes_to_time($cursor, $durationMinutes) <= $dayEnd) {
        $candidateStart = local_datetime($date, $cursor);
        $candidateEnd = (clone $candidateStart)->add(new DateInterval('PT' . $durationMinutes . 'M'));
        $cursorEndTime = add_minutes_to_time($cursor, $durationMinutes);

        $inBreak = false;
        foreach ($breaks as $b) {
            if ($cursor < $b['end_time'] && $cursorEndTime > $b['start_time']) {
                $inBreak = true;
                break;
            }
        }

        if (!$inBreak && !has_conflict($pdo, $staffId, $candidateStart, $candidateEnd)) {
            $slots[] = to_iso($candidateStart);
        }

        $cursor = add_minutes_to_time($cursor, $stepMinutes);
    }

    return $slots;
}

/** Garbage-collects holds nobody confirmed in time. Returns how many rows were removed. Called only by cron-reminders.php. */
function release_expired_holds(PDO $pdo): int {
    $stmt = $pdo->prepare('DELETE FROM appointments WHERE hold_expires_at IS NOT NULL AND hold_expires_at < UTC_TIMESTAMP()');
    $stmt->execute();
    return $stmt->rowCount();
}

/** "HH:MM:SS" + minutes -> "HH:MM:SS", pure time-of-day arithmetic (no date/timezone involved — matches the Postgres `time` + interval arithmetic in the original function). */
function add_minutes_to_time(string $time, int $minutes): string {
    [$h, $m, $s] = array_map('intval', explode(':', $time));
    $total = $h * 60 + $m + $minutes;
    $h2 = intdiv($total, 60) % 24;
    $m2 = $total % 60;
    return sprintf('%02d:%02d:%02d', $h2, $m2, $s);
}
