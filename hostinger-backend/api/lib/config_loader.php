<?php
/** Loads config.php, with a friendlier error than a raw PHP fatal if it's still missing. */

$__configPath = __DIR__ . '/../config.php';
if (!file_exists($__configPath)) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode([
        'error' => 'api/config.php is missing. Copy api/config.example.php to api/config.php and fill in your database details (see hostinger-backend/README.md).',
    ]);
    exit;
}
require_once $__configPath;
