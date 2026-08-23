<?php
/**
 * The admin/staff "book instantly, no hold" path — src/lib/admin/actions/
 * appointments.ts's createAdminAppointment. Despite the name (kept for
 * parity with the original create_public_appointment RPC), this is NOT
 * reachable by anonymous visitors — see require_admin() below. The public
 * booking flow uses rpc_create_appointment_hold.php +
 * rpc_confirm_appointment_hold.php instead.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/uuid.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/booking.php';

send_cors_headers();
$admin = require_admin(['owner', 'admin', 'staff']);

$body = json_body();
$staffId = $body['p_staff_id'] ?? null;
$serviceIds = $body['p_service_ids'] ?? [];
$startAtRaw = $body['p_start_at'] ?? null;
$customerName = $body['p_customer_name'] ?? null;
$customerPhone = $body['p_customer_phone'] ?? null;
$customerEmail = $body['p_customer_email'] ?? null;
$note = $body['p_note'] ?? null;
$notifyCustomer = array_key_exists('p_notify_customer', $body) ? (bool) $body['p_notify_customer'] : true;

if (!$staffId || empty($serviceIds) || !$startAtRaw || !$customerName || !$customerPhone) {
    respond_error('Eksik bilgi.', 400);
}
// A 'staff' role can only book for themselves — the same "is_staff_self"
// check RLS applied to this table's insert policy.
if ($admin['role'] === 'staff' && $staffId !== $admin['staffId']) {
    respond_error('Forbidden', 403);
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
    if (has_conflict($pdo, $staffId, $startAt, $endAt)) {
        $pdo->rollBack();
        respond_error('SLOT_UNAVAILABLE', 409);
    }

    $stmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ? LIMIT 1');
    $stmt->execute([$customerPhone]);
    $customerRow = $stmt->fetch();
    if ($customerRow) {
        $customerId = $customerRow['id'];
    } else {
        $customerId = uuid4();
        $pdo->prepare('INSERT INTO customers (id, full_name, phone, email) VALUES (?, ?, ?, ?)')
            ->execute([$customerId, $customerName, $customerPhone, $customerEmail]);
    }

    $appointmentId = uuid4();
    $pdo->prepare(
        'INSERT INTO appointments (id, staff_id, customer_id, start_at, end_at, status, customer_name, customer_phone, customer_email, note, total_price, total_duration_minutes, notify_customer, created_by)
         VALUES (?, ?, ?, ?, ?, "pending", ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $appointmentId, $staffId, $customerId, to_mysql($startAt), to_mysql($endAt),
        $customerName, $customerPhone, $customerEmail, $note, $totalPrice, $totalDuration,
        $notifyCustomer ? 1 : 0, $admin['userId'],
    ]);

    $insSvc = $pdo->prepare('INSERT INTO appointment_services (id, appointment_id, service_id, name, price, duration_minutes) VALUES (?, ?, ?, ?, ?, ?)');
    foreach ($svcRows as $s) {
        $insSvc->execute([uuid4(), $appointmentId, $s['id'], $s['name'], $s['price'], $s['duration_minutes']]);
    }

    $pdo->commit();
} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    respond_error('Randevu oluşturulamadı.', 500);
}

respond($appointmentId);
