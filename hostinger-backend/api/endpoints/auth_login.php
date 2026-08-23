<?php
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/auth.php';

send_cors_headers();
start_session();

$body = json_body();
$email = trim((string)($body['email'] ?? ''));
$password = (string)($body['password'] ?? '');
if ($email === '' || $password === '') {
    respond_error('E-posta ve şifre gerekli.', 400);
}

$stmt = db()->prepare('SELECT id, password_hash FROM admin_users WHERE email = ?');
$stmt->execute([$email]);
$row = $stmt->fetch();

if (!$row || !password_verify($password, $row['password_hash'])) {
    respond_error('E-posta veya şifre hatalı.', 401);
}

session_regenerate_id(true);
$_SESSION['admin_user_id'] = $row['id'];

respond(current_admin());
