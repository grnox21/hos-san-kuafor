<?php
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';

send_cors_headers();

$body = json_body();
$appointmentId = $body['p_appointment_id'] ?? null;
if (!$appointmentId) {
    respond_error('p_appointment_id is required.', 400);
}

db()->prepare('DELETE FROM appointments WHERE id = ? AND hold_expires_at IS NOT NULL')->execute([$appointmentId]);
respond(null);
