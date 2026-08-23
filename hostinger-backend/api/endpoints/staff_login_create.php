<?php
/**
 * Creates a login for a staff member — src/lib/admin/actions/staff.ts's
 * createStaffLogin. Unlike the interim static-export/Supabase build, this
 * works fully here: there's no "service-role-only" API to worry about in
 * plain PHP, this endpoint just needs the right role to call it.
 */
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/uuid.php';

send_cors_headers();
require_admin(['owner', 'admin']);

$body = json_body();
$staffId = $body['staffId'] ?? null;
$email = trim((string) ($body['email'] ?? ''));
$password = (string) ($body['password'] ?? '');

if (!$staffId || $email === '' || strlen($password) < 6) {
    respond_error('Eksik bilgi (şifre en az 6 karakter olmalı).', 400);
}

$pdo = db();
$stmt = $pdo->prepare('SELECT id FROM staff_members WHERE id = ?');
$stmt->execute([$staffId]);
if (!$stmt->fetch()) {
    respond_error('Ekip üyesi bulunamadı.', 404);
}

try {
    $pdo->prepare('INSERT INTO admin_users (id, email, password_hash, role, staff_id) VALUES (?, ?, ?, "staff", ?)')
        ->execute([uuid4(), $email, password_hash($password, PASSWORD_BCRYPT), $staffId]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        respond_error('Bu e-posta zaten kayıtlı.', 409);
    }
    respond_error('Hesap oluşturulamadı.', 500);
}

respond(['ok' => true]);
