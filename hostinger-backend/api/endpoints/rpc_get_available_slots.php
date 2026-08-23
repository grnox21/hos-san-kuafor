<?php
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/booking.php';

send_cors_headers();

$body = json_body();
$staffId = $body['p_staff_id'] ?? null;
$date = $body['p_date'] ?? null;
$duration = (int) ($body['p_duration_minutes'] ?? 0);
$step = (int) ($body['p_slot_step_minutes'] ?? 15);

if (!$staffId || !$date || $duration <= 0) {
    respond_error('p_staff_id, p_date, and p_duration_minutes are required.', 400);
}

$slots = compute_available_slots(db(), $staffId, $date, $duration, $step);
// Shape matches the Postgres function's `table (slot_start timestamptz)` return — an array of one-key rows.
respond(array_map(fn($s) => ['slot_start' => $s], $slots));
