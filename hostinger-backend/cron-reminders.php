<?php
/**
 * Two jobs in one, meant to be hit on a schedule — the PHP/MySQL port of
 * the old Next.js /api/cron/reminders route (bookingsystemspec.md §6):
 *   1. Release expired, never-confirmed holds so their slots free up.
 *   2. Send each upcoming appointment its one reminder, exactly once —
 *      reminder_sent_at is the guard against double-sending on the next run.
 *
 * Set up as a Hostinger Cron Job (hPanel → Advanced → Cron Jobs). Either
 * form works:
 *   - Run this file directly with the PHP CLI (no secret needed — only
 *     someone with shell/cron access on your own hosting can do this):
 *       php /home/<you>/public_html/hostinger-backend/cron-reminders.php
 *   - Hit it over HTTP (e.g. via curl/wget, if that's what your cron UI
 *     offers) — then CRON_SECRET in api/config.php is required:
 *       curl "https://your-domain/hostinger-backend/cron-reminders.php?secret=<CRON_SECRET>"
 * Suggested cadence: every 5–10 minutes.
 */

require_once __DIR__ . '/api/lib/db.php';
require_once __DIR__ . '/api/lib/booking.php';

$isCli = PHP_SAPI === 'cli';

if (!$isCli) {
    $provided = null;
    foreach (getallheaders() as $name => $value) {
        if (strtolower($name) === 'authorization') {
            $provided = preg_replace('/^Bearer\s+/i', '', $value);
        }
    }
    $provided = $provided ?? ($_GET['secret'] ?? null);
    if ($provided !== CRON_SECRET) {
        http_response_code(401);
        header('Content-Type: application/json');
        echo json_encode(['error' => 'Unauthorized']);
        exit;
    }
}

$pdo = db();
$released = release_expired_holds($pdo);

// Reminder sending: real WhatsApp delivery was never implemented against a
// live provider in the original app either (see src/lib/admin/actions/
// settings.ts's sendTestWhatsAppMessage) — this mirrors that exactly, so
// today this only marks reminder_sent_at as a bookkeeping flag. Wire in a
// real Meta Cloud API / Twilio call here, reading credentials from this
// script's own environment (never the database), when a real provider is
// configured.
$windowEnd = (new DateTime('now', new DateTimeZone('UTC')))->add(new DateInterval('PT35M'));
$stmt = $pdo->prepare(
    'SELECT id FROM appointments
     WHERE hold_expires_at IS NULL AND reminder_sent_at IS NULL
       AND status IN ("pending", "confirmed")
       AND start_at >= UTC_TIMESTAMP() AND start_at <= ?'
);
$stmt->execute([$windowEnd->format('Y-m-d H:i:s')]);
$due = $stmt->fetchAll();

$reminded = 0;
$mark = $pdo->prepare('UPDATE appointments SET reminder_sent_at = UTC_TIMESTAMP() WHERE id = ?');
foreach ($due as $row) {
    $mark->execute([$row['id']]);
    $reminded++;
}

$result = ['ok' => true, 'releasedHolds' => $released, 'remindersSent' => $reminded];
if ($isCli) {
    echo json_encode($result, JSON_PRETTY_PRINT), PHP_EOL;
} else {
    header('Content-Type: application/json');
    echo json_encode($result);
}
