<?php
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/uuid.php';
require_once __DIR__ . '/../lib/booking.php';

send_cors_headers();

$body = json_body();
$appointmentId = $body['p_appointment_id'] ?? null;
$customerName = $body['p_customer_name'] ?? null;
$customerPhone = $body['p_customer_phone'] ?? null;
$customerEmail = $body['p_customer_email'] ?? null;
$note = $body['p_note'] ?? null;
$notifyCustomer = array_key_exists('p_notify_customer', $body) ? (bool) $body['p_notify_customer'] : true;

if (!$appointmentId || !$customerName || !$customerPhone) {
    respond_error('Eksik bilgi.', 400);
}

$pdo = db();
$pdo->beginTransaction();
try {
    $stmt = $pdo->prepare('SELECT * FROM appointments WHERE id = ? FOR UPDATE');
    $stmt->execute([$appointmentId]);
    $appt = $stmt->fetch();

    if (!$appt) {
        $pdo->rollBack();
        respond_error('HOLD_NOT_FOUND', 404);
    }
    if ($appt['hold_expires_at'] === null) {
        $pdo->rollBack();
        respond_error('ALREADY_CONFIRMED', 409);
    }

    $holdExpiresAt = new DateTime($appt['hold_expires_at'], new DateTimeZone('UTC'));
    $now = new DateTime('now', new DateTimeZone('UTC'));
    if ($holdExpiresAt < $now) {
        $pdo->prepare('DELETE FROM appointments WHERE id = ?')->execute([$appointmentId]);
        $pdo->commit();
        respond_error('HOLD_EXPIRED', 409);
    }

    $startAt = new DateTime($appt['start_at'], new DateTimeZone('UTC'));
    $endAt = new DateTime($appt['end_at'], new DateTimeZone('UTC'));
    if (has_conflict($pdo, $appt['staff_id'], $startAt, $endAt, $appointmentId)) {
        $pdo->prepare('DELETE FROM appointments WHERE id = ?')->execute([$appointmentId]);
        $pdo->commit();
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

    $pdo->prepare(
        'UPDATE appointments SET customer_id = ?, customer_name = ?, customer_phone = ?, customer_email = ?, note = ?, notify_customer = ?, hold_expires_at = NULL WHERE id = ?'
    )->execute([$customerId, $customerName, $customerPhone, $customerEmail, $note, $notifyCustomer ? 1 : 0, $appointmentId]);

    $pdo->commit();
} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    respond_error('Randevu onaylanamadı. Lütfen tekrar deneyin veya bizi arayın.', 500);
}

respond($appointmentId);
