<?php
require_once __DIR__ . '/../lib/response.php';
require_once __DIR__ . '/../lib/auth.php';

send_cors_headers();
start_session();
$_SESSION = [];
session_destroy();
respond(['ok' => true]);
