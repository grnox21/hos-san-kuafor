<?php
/**
 * Generic table CRUD endpoint — the PHP/MySQL replacement for Supabase's
 * PostgREST + RLS. One POST endpoint, `{table, action, ...}` in the JSON
 * body; the shape of the filter vocabulary (filters/orGroups/order/limit/
 * count/single) matches exactly what src/lib/supabase/client.ts's shim
 * sends, which in turn exists so every existing `.from(table).select()...`
 * call site in the frontend keeps working unchanged.
 *
 * There is no RLS here — $TABLES below is the single source of truth for
 * what each table allows, re-implementing supabase/migrations/0001_init.sql's
 * policies by hand. If you add a table or a new access rule, it MUST be
 * added here, not just trusted from the frontend.
 */

require_once __DIR__ . '/lib/response.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/auth.php';
require_once __DIR__ . '/lib/uuid.php';

send_cors_headers();

// ---------------------------------------------------------------------------
// Permission levels: 'public' (no auth needed), 'admin_or_owner',
// 'owner', or 'staff_scoped' (admin_or_owner see everything; a signed-in
// staff role only sees/writes rows where staff_id is their own — enforced
// below by force-injecting an extra filter, the same effect RLS had).
// ---------------------------------------------------------------------------
$TABLES = [
    'staff_members' => [
        'columns' => ['id', 'name', 'slug', 'photo_url', 'bio', 'specialty', 'contact_number', 'is_active', 'sort_order', 'created_at'],
        'select' => 'public', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'staff_photos' => [
        'columns' => ['id', 'staff_id', 'storage_path', 'sort_order', 'created_at'],
        'select' => 'public', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'services' => [
        'columns' => ['id', 'name', 'description', 'price', 'duration_minutes', 'is_active', 'sort_order', 'created_at'],
        'select' => 'public', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'gallery_images' => [
        'columns' => ['id', 'storage_path', 'alt_text', 'pages', 'sort_order', 'created_at'],
        'select' => 'public', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'site_settings' => [
        'columns' => ['key', 'value'],
        'select' => 'public', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'upsert' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'customers' => [
        'columns' => ['id', 'full_name', 'phone', 'email', 'created_at'],
        'select' => 'admin_or_owner', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'appointments' => [
        'columns' => ['id', 'staff_id', 'customer_id', 'start_at', 'end_at', 'status', 'customer_name', 'customer_phone', 'customer_email', 'note', 'total_price', 'total_duration_minutes', 'notify_customer', 'created_by', 'created_at', 'hold_expires_at', 'reminder_sent_at'],
        'select' => 'staff_scoped', 'insert' => 'staff_scoped', 'update' => 'staff_scoped', 'delete' => 'owner',
    ],
    'working_hours' => [
        'columns' => ['id', 'staff_id', 'weekday', 'is_closed', 'start_time', 'end_time'],
        'select' => 'staff_scoped', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'upsert' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'break_times' => [
        'columns' => ['id', 'staff_id', 'weekday', 'start_time', 'end_time'],
        'select' => 'staff_scoped', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'blocked_times' => [
        'columns' => ['id', 'staff_id', 'start_at', 'end_at', 'reason', 'created_at'],
        'select' => 'staff_scoped_nullable', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'notification_provider_settings' => [
        'columns' => ['id', 'provider', 'notifications_enabled', 'send_customer_confirmation', 'send_customer_reminder', 'updated_at'],
        'select' => 'admin_or_owner', 'insert' => 'admin_or_owner', 'update' => 'admin_or_owner', 'delete' => 'owner',
    ],
    'admin_users' => [
        'columns' => ['id', 'email', 'role', 'staff_id', 'created_at'],
        'select' => 'admin_or_owner', 'insert' => 'owner', 'update' => 'owner', 'delete' => 'owner',
    ],
];

$body = json_body();
$table = $body['table'] ?? '';
$action = $body['action'] ?? '';

if (!isset($TABLES[$table])) {
    respond_error("Unknown table: $table", 400);
}
$def = $TABLES[$table];
$allowedCols = $def['columns'];

$admin = current_admin();

function check_permission(string $level, ?array $admin): bool {
    if ($level === 'public') return true;
    if ($level === 'owner') return is_owner($admin);
    if ($level === 'admin_or_owner') return is_admin_or_owner($admin);
    // staff_scoped / staff_scoped_nullable: admin/owner see everything; a
    // 'staff' role is let through here (any signed-in admin_users row) but
    // then narrowed to only their own staff_id's rows by
    // staff_scope_clause() below — that narrowing is what actually
    // enforces this, not this function.
    return $admin !== null;
}

$permLevel = $def[$action] ?? null;
if ($permLevel === null) {
    respond_error("Unsupported action '$action' on '$table'", 400);
}
if (!check_permission($permLevel, $admin)) {
    respond_error($admin ? 'Forbidden' : 'Unauthorized', $admin ? 403 : 401);
}

/** Forces the same row-level narrowing RLS used to apply for a 'staff' role caller. Returns [sql, params] to AND onto the WHERE clause, or ['', []] if no narrowing applies. */
function staff_scope_clause(string $table, string $selectLevel, ?array $admin): array {
    if ($selectLevel === 'admin_or_owner' || $selectLevel === 'public' || $selectLevel === 'owner') {
        return ['', []];
    }
    if (is_admin_or_owner($admin)) {
        return ['', []]; // owner/admin see everything.
    }
    // Only a 'staff' role reaches here for a staff_scoped(_nullable) table.
    if ($admin === null || $admin['role'] !== 'staff' || !$admin['staffId']) {
        return ['1=0', []]; // no session, or a staff row with no staff_id linked — see nothing.
    }
    if ($selectLevel === 'staff_scoped_nullable') {
        return ['(staff_id = ? OR staff_id IS NULL)', [$admin['staffId']]];
    }
    return ['staff_id = ?', [$admin['staffId']]];
}

/**
 * PDO with real prepared statements (ATTR_EMULATE_PREPARES => false, set in
 * lib/db.php) binds a PHP bool as an empty string, not 0/1 — MySQL then
 * rejects it for any numeric column (TINYINT(1) booleans here). Every value
 * that reaches a `?` placeholder — filters, insert/update values — must go
 * through this first.
 */
function to_db_value($v) {
    if (is_bool($v)) return $v ? 1 : 0;
    return $v;
}

function col_or_400(string $col, array $allowed): string {
    if (!in_array($col, $allowed, true)) {
        respond_error("Unknown column: $col", 400);
    }
    return $col;
}

$OPS = [
    'eq' => '=', 'neq' => '<>', 'gt' => '>', 'gte' => '>=', 'lt' => '<', 'lte' => '<=', 'ilike' => 'LIKE',
];

/** Builds "WHERE ..." SQL + bound params from the filters/orGroups the shim sent. */
function build_where(array $filters, array $orGroups, array $allowedCols, array $OPS, array $extra): array {
    $clauses = [];
    $params = [];

    foreach ($filters as $f) {
        $col = col_or_400($f['col'], $allowedCols);
        $op = $f['op'];
        if ($op === 'is') {
            // value is always null in practice here (is.null) — "is not null" isn't used anywhere in this codebase.
            $clauses[] = "`$col` IS NULL";
        } elseif ($op === 'in') {
            $vals = $f['value'];
            if (empty($vals)) {
                $clauses[] = '1=0';
            } else {
                $placeholders = implode(',', array_fill(0, count($vals), '?'));
                $clauses[] = "`$col` IN ($placeholders)";
                foreach ($vals as $v) $params[] = to_db_value($v);
            }
        } elseif ($op === 'contains') {
            // JSON array "contains" — pages column: does the JSON array include this one string?
            $clauses[] = "JSON_CONTAINS(`$col`, ?)";
            $params[] = json_encode($f['value']);
        } elseif ($op === 'not_is') {
            $clauses[] = "`$col` IS NOT NULL";
        } elseif (isset($OPS[$op])) {
            $clauses[] = "`$col` " . $OPS[$op] . ' ?';
            $params[] = to_db_value($f['value']);
        } else {
            respond_error("Unsupported operator: $op", 400);
        }
    }

    foreach ($orGroups as $group) {
        $orParts = [];
        foreach ($group as $f) {
            $col = col_or_400($f['col'], $allowedCols);
            $op = $f['op'];
            if ($op === 'is') {
                $orParts[] = "`$col` IS NULL";
            } elseif (isset($OPS[$op])) {
                $orParts[] = "`$col` " . $OPS[$op] . ' ?';
                $params[] = to_db_value($f['value']);
            } else {
                respond_error("Unsupported operator in or(): $op", 400);
            }
        }
        if ($orParts) {
            $clauses[] = '(' . implode(' OR ', $orParts) . ')';
        }
    }

    if ($extra['sql']) {
        $clauses[] = $extra['sql'];
        foreach ($extra['params'] as $p) $params[] = $p;
    }

    $sql = $clauses ? ('WHERE ' . implode(' AND ', $clauses)) : '';
    return [$sql, $params];
}

$pdo = db();

if ($action === 'select') {
    $selectRaw = $body['select'] ?? '*';
    $cols = $selectRaw === '*' ? $allowedCols : array_map(fn($c) => col_or_400(trim($c), $allowedCols), explode(',', $selectRaw));
    $colSql = implode(', ', array_map(fn($c) => "`$c`", $cols));

    $scope = staff_scope_clause($table, $def['select'], $admin);
    [$whereSql, $whereParams] = build_where($body['filters'] ?? [], $body['orGroups'] ?? [], $allowedCols, $OPS, ['sql' => $scope[0], 'params' => $scope[1]]);

    $head = !empty($body['head']);
    $countMode = $body['count'] ?? null;

    $count = null;
    if ($countMode === 'exact') {
        $stmt = $pdo->prepare("SELECT COUNT(*) AS c FROM `$table` $whereSql");
        $stmt->execute($whereParams);
        $count = (int) $stmt->fetch()['c'];
    }

    if ($head) {
        respond_with_count(null, $count);
    }

    $orderSql = '';
    if (!empty($body['order'])) {
        $col = col_or_400($body['order']['col'], $allowedCols);
        $dir = !empty($body['order']['ascending']) ? 'ASC' : 'DESC';
        $orderSql = "ORDER BY `$col` $dir";
    }
    $limitSql = '';
    if (!empty($body['limit'])) {
        $limitSql = 'LIMIT ' . (int) $body['limit'];
    }

    $stmt = $pdo->prepare("SELECT $colSql FROM `$table` $whereSql $orderSql $limitSql");
    $stmt->execute($whereParams);
    $rows = $stmt->fetchAll();
    $rows = array_map(fn($r) => cast_row($table, $r), $rows);

    if (!empty($body['single'])) {
        if (count($rows) !== 1) respond_error('Row not found', 406);
        respond_with_count($rows[0], $count);
    }
    if (!empty($body['maybeSingle'])) {
        respond_with_count($rows[0] ?? null, $count);
    }
    respond_with_count($rows, $count);
} elseif ($action === 'insert' || $action === 'upsert') {
    $values = $body['values'] ?? [];
    $rowsIn = array_is_list($values) ? $values : [$values];
    $inserted = [];

    foreach ($rowsIn as $row) {
        $row = array_intersect_key($row, array_flip($allowedCols));
        // staff_scoped write with a non-admin/owner caller: only allow
        // writing rows for their own staff_id (the RLS "with check" this
        // replaces). In practice appointments are only ever written
        // through the RPC endpoints, not this generic path — this is
        // defense in depth against a direct API call.
        if ($def['insert'] === 'staff_scoped' && !is_admin_or_owner($admin)) {
            if (!isset($row['staff_id']) || $row['staff_id'] !== ($admin['staffId'] ?? null)) {
                respond_error('Forbidden', 403);
            }
        }
        if (!isset($row['id']) && in_array('id', $allowedCols, true) && $table !== 'notification_provider_settings') {
            $row['id'] = uuid4();
        }
        if (isset($row['pages']) && is_array($row['pages'])) {
            $row['pages'] = json_encode($row['pages']);
        }
        $insertCols = array_keys($row);
        $insertColSql = implode(', ', array_map(fn($c) => "`$c`", $insertCols));
        $placeholders = implode(', ', array_fill(0, count($insertCols), '?'));

        if ($action === 'upsert') {
            $updateSql = implode(', ', array_map(fn($c) => "`$c` = VALUES(`$c`)", $insertCols));
            $sql = "INSERT INTO `$table` ($insertColSql) VALUES ($placeholders) ON DUPLICATE KEY UPDATE $updateSql";
        } else {
            $sql = "INSERT INTO `$table` ($insertColSql) VALUES ($placeholders)";
        }
        try {
            $stmt = $pdo->prepare($sql);
            $stmt->execute(array_map('to_db_value', array_values($row)));
        } catch (PDOException $e) {
            respond_error(db_error_message($e), 400);
        }

        // Select the FULL row back (not just the columns the caller sent) —
        // callers commonly rely on server-generated defaults (id,
        // created_at, sort_order, ...) being present in the response.
        $fullColSql = implode(', ', array_map(fn($c) => "`$c`", $allowedCols));
        $idCol = in_array('id', $allowedCols, true) ? 'id' : ($table === 'site_settings' ? 'key' : 'id');
        $idVal = $row[$idCol] ?? null;
        if ($idVal !== null) {
            $stmt2 = $pdo->prepare("SELECT $fullColSql FROM `$table` WHERE `$idCol` = ?");
            $stmt2->execute([$idVal]);
            $fresh = $stmt2->fetch();
            if ($fresh) $inserted[] = cast_row($table, $fresh);
        }
    }

    respond(array_is_list($values) ? $inserted : ($inserted[0] ?? null));
} elseif ($action === 'update') {
    $values = $body['values'] ?? [];
    $values = array_intersect_key($values, array_flip($allowedCols));
    if (isset($values['pages']) && is_array($values['pages'])) {
        $values['pages'] = json_encode($values['pages']);
    }
    if (empty($values)) respond_error('No columns to update', 400);

    $scope = staff_scope_clause($table, $def['select'], $admin);
    [$whereSql, $whereParams] = build_where($body['filters'] ?? [], $body['orGroups'] ?? [], $allowedCols, $OPS, ['sql' => $scope[0], 'params' => $scope[1]]);
    if ($whereSql === '') respond_error('Refusing to update every row (no filter given)', 400);

    $setSql = implode(', ', array_map(fn($c) => "`$c` = ?", array_keys($values)));
    try {
        $stmt = $pdo->prepare("UPDATE `$table` SET $setSql $whereSql");
        $stmt->execute(array_map('to_db_value', array_merge(array_values($values), $whereParams)));
    } catch (PDOException $e) {
        respond_error(db_error_message($e), 400);
    }
    respond(['ok' => true]);
} elseif ($action === 'delete') {
    $scope = staff_scope_clause($table, $def['select'], $admin);
    [$whereSql, $whereParams] = build_where($body['filters'] ?? [], $body['orGroups'] ?? [], $allowedCols, $OPS, ['sql' => $scope[0], 'params' => $scope[1]]);
    if ($whereSql === '') respond_error('Refusing to delete every row (no filter given)', 400);

    $selectBack = !empty($body['select']);
    $before = [];
    if ($selectBack) {
        $stmt0 = $pdo->prepare("SELECT * FROM `$table` $whereSql");
        $stmt0->execute($whereParams);
        $before = array_map(fn($r) => cast_row($table, $r), $stmt0->fetchAll());
    }

    $stmt = $pdo->prepare("DELETE FROM `$table` $whereSql");
    $stmt->execute($whereParams);
    respond($selectBack ? $before : ['ok' => true]);
} else {
    respond_error("Unsupported action: $action", 400);
}

/** Casts MySQL's string-typed booleans/JSON back to the shapes the frontend (which expects Postgres-shaped rows) already assumes. */
function cast_row(string $table, array $row): array {
    $boolCols = [
        'is_active', 'is_closed', 'notify_customer', 'notifications_enabled',
        'send_customer_confirmation', 'send_customer_reminder',
    ];
    foreach ($row as $k => $v) {
        if (in_array($k, $boolCols, true)) {
            $row[$k] = (bool) $v;
        } elseif ($k === 'pages' && is_string($v)) {
            $row[$k] = json_decode($v, true) ?? [];
        } elseif (($k === 'price' || $k === 'total_price') && $v !== null) {
            $row[$k] = (float) $v;
        }
    }
    return $row;
}

function respond_with_count($data, ?int $count): void {
    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['data' => $data, 'error' => null, 'count' => $count]);
    exit;
}

function db_error_message(PDOException $e): string {
    // 23000 = integrity constraint violation (unique key, FK, CHECK) — the
    // one class of DB error the frontend actually branches on (e.g. "slug
    // must be unique").
    if ($e->getCode() === '23000') {
        return 'Bu değer zaten kullanılıyor veya bağlı bir kayıt var.';
    }
    return 'Veritabanı hatası.';
}
