<?php
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/auth.php';

send_cors_headers();
require_admin(['owner']); // defense in depth — the Postgres function also refused non-owner callers.

$body = json_body();
$from = $body['p_from'] ?? null;
$to = $body['p_to'] ?? null;
if (!$from || !$to) {
    respond_error('p_from and p_to are required.', 400);
}

$stmt = db()->prepare(
    'SELECT s.id AS staff_id, s.name AS staff_name,
            COUNT(a.id) AS appointment_count,
            COALESCE(SUM(a.total_price), 0) AS revenue
     FROM staff_members s
     LEFT JOIN appointments a
       ON a.staff_id = s.id AND a.status = "completed" AND DATE(a.start_at) BETWEEN ? AND ?
     GROUP BY s.id, s.name
     ORDER BY s.sort_order'
);
$stmt->execute([$from, $to]);
$rows = $stmt->fetchAll();
foreach ($rows as &$r) {
    $r['appointment_count'] = (int) $r['appointment_count'];
    $r['revenue'] = (float) $r['revenue'];
}
respond($rows);
