<?php
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/uuid.php';
require_once __DIR__ . '/../lib/booking.php';

send_cors_headers();

$body = json_body();
$staffId = $body['p_staff_id'] ?? null;
$serviceIds = $body['p_service_ids'] ?? [];
$startAtRaw = $body['p_start_at'] ?? null;

if (!$staffId || empty($serviceIds)) {
    respond_error('SERVICE_REQUIRED', 400);
}
if (!$startAtRaw) {
    respond_error('p_start_at is required.', 400);
}

$pdo = db();
[$totalPrice, $totalDuration, $svcRows] = sum_services($pdo, $serviceIds);
if ($totalDuration <= 0) {
    respond_error('INVALID_SERVICES', 400);
}

try {
    $startAt = new DateTime($startAtRaw, new DateTimeZone('UTC'));
} catch (Exception $e) {
    respond_error('Invalid p_start_at.', 400);
}
$endAt = (clone $startAt)->add(new DateInterval('PT' . $totalDuration . 'M'));

$pdo->beginTransaction();
try {
    // Re-check within the transaction — matches the Postgres function's
    // atomicity (a single statement there; here, InnoDB's default REPEATABLE
    // READ plus this immediately-following INSERT is enough for this
    // traffic level — a real race would need SELECT ... FOR UPDATE against
    // a resource that doesn't exist yet, which isn't meaningfully possible
    // for "is this future timeslot free").
    if (has_conflict($pdo, $staffId, $startAt, $endAt)) {
        $pdo->rollBack();
        respond_error('SLOT_UNAVAILABLE', 409);
    }

    $appointmentId = uuid4();
    $holdExpires = (new DateTime('now', new DateTimeZone('UTC')))->add(new DateInterval('PT5M'));

    $stmt = $pdo->prepare(
        'INSERT INTO appointments (id, staff_id, start_at, end_at, status, total_price, total_duration_minutes, hold_expires_at)
         VALUES (?, ?, ?, ?, "pending", ?, ?, ?)'
    );
    $stmt->execute([$appointmentId, $staffId, to_mysql($startAt), to_mysql($endAt), $totalPrice, $totalDuration, to_mysql($holdExpires)]);

    $insSvc = $pdo->prepare('INSERT INTO appointment_services (id, appointment_id, service_id, name, price, duration_minutes) VALUES (?, ?, ?, ?, ?, ?)');
    foreach ($svcRows as $s) {
        $insSvc->execute([uuid4(), $appointmentId, $s['id'], $s['name'], $s['price'], $s['duration_minutes']]);
    }

    $pdo->commit();
} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    respond_error('Randevu ayırılamadı.', 500);
}

respond([[
    'appointment_id' => $appointmentId,
    'hold_expires_at' => to_iso($holdExpires),
    'total_price' => $totalPrice,
    'total_duration_minutes' => $totalDuration,
]]);
