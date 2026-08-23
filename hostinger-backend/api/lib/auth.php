<?php
/**
 * Session-based admin auth — the PHP/MySQL equivalent of Supabase Auth +
 * the auth_admin_role()/is_owner()/is_admin_or_owner()/is_staff_self()
 * helpers in supabase/migrations/0001_init.sql. There is no RLS here, so
 * every endpoint that used to rely on a Postgres policy must call
 * require_admin()/current_admin() itself — see api/table.php's per-table
 * permission map for where that happens.
 */

require_once __DIR__ . '/config_loader.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/response.php';

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 30, // 30 days
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_name('sc_admin_session');
    session_start();
}

/** Current admin, or null if nobody's signed in. Shape matches src/lib/admin/use-admin.tsx's CurrentAdmin. */
function current_admin(): ?array {
    start_session();
    if (empty($_SESSION['admin_user_id'])) {
        return null;
    }
    $stmt = db()->prepare(
        'SELECT au.id, au.email, au.role, au.staff_id, sm.name AS staff_name
         FROM admin_users au
         LEFT JOIN staff_members sm ON sm.id = au.staff_id
         WHERE au.id = ?'
    );
    $stmt->execute([$_SESSION['admin_user_id']]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    return [
        'userId' => $row['id'],
        'email' => $row['email'],
        'role' => $row['role'],
        'staffId' => $row['staff_id'],
        'staffName' => $row['staff_name'],
    ];
}

/** Exits with 401/403 if the caller isn't signed in (or, with $allowed, isn't one of those roles). */
function require_admin(?array $allowed = null): array {
    $admin = current_admin();
    if (!$admin) {
        respond_error('Unauthorized', 401);
    }
    if ($allowed !== null && !in_array($admin['role'], $allowed, true)) {
        respond_error('Forbidden', 403);
    }
    return $admin;
}

function is_owner(?array $admin): bool {
    return $admin !== null && $admin['role'] === 'owner';
}

function is_admin_or_owner(?array $admin): bool {
    return $admin !== null && in_array($admin['role'], ['owner', 'admin'], true);
}

function is_staff_self(?array $admin, ?string $targetStaffId): bool {
    return $admin !== null && $admin['role'] === 'staff' && $targetStaffId !== null && $admin['staffId'] === $targetStaffId;
}
