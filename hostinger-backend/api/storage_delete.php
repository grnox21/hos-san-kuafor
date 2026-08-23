<?php
/** Deletes a previously-uploaded file. Owner only, matching the original Storage bucket policies. */
require_once __DIR__ . '/lib/response.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/auth.php';

send_cors_headers();
require_admin(['owner']);

$body = json_body();
$bucket = $body['bucket'] ?? '';
$path = $body['path'] ?? '';
$ALLOWED_BUCKETS = ['staff-photos', 'gallery'];

if (!in_array($bucket, $ALLOWED_BUCKETS, true) || $path === '') {
    respond_error('Invalid bucket/path.', 400);
}
// Reject any path that could escape the bucket directory.
if (str_contains($path, '..') || str_starts_with($path, '/')) {
    respond_error('Invalid path.', 400);
}

$fullPath = __DIR__ . '/../uploads/' . $bucket . '/' . $path;
$realBase = realpath(__DIR__ . '/../uploads/' . $bucket);
$realTarget = realpath($fullPath);
if ($realTarget !== false && $realBase !== false && str_starts_with($realTarget, $realBase) && is_file($realTarget)) {
    @unlink($realTarget);
}

respond(['ok' => true]);
