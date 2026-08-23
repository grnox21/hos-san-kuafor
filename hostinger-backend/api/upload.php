<?php
/**
 * File upload — the PHP/MySQL replacement for Supabase Storage (which had
 * "public read, admin/owner write" bucket policies for `staff-photos` and
 * `gallery`, mirrored here as a plain admin-only upload endpoint that
 * writes straight into ../uploads/<bucket>/<path>, served back out as
 * ordinary static files by Apache. See ../README.md for the exact folder
 * layout this assumes (uploads/ must be a public sibling of this api/
 * folder). The caller supplies the full relative path (matching Supabase
 * Storage's `.upload(path, file)` — see src/lib/supabase/client.ts's shim)
 * so the existing admin action files that built those paths didn't need
 * to change at all.
 */
require_once __DIR__ . '/lib/response.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/auth.php';

send_cors_headers();
require_admin(['owner', 'admin']);

$ALLOWED_BUCKETS = ['staff-photos', 'gallery'];
$MAX_BYTES = 15 * 1024 * 1024; // matches the original bucket's file_size_limit
$ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

$bucket = $_POST['bucket'] ?? '';
$path = $_POST['path'] ?? '';
if (!in_array($bucket, $ALLOWED_BUCKETS, true)) {
    respond_error('Unknown bucket.', 400);
}
if ($path === '' || str_contains($path, '..') || str_starts_with($path, '/')) {
    respond_error('Invalid path.', 400);
}
if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    respond_error('Dosya bulunamadı.', 400);
}
$file = $_FILES['file'];
if ($file['size'] > $MAX_BYTES) {
    respond_error('Dosya çok büyük (limit 15MB).', 400);
}

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);
if (!in_array($mime, $ALLOWED_MIME, true)) {
    respond_error('Yalnızca JPEG, PNG veya WebP yüklenebilir.', 400);
}

$destPath = __DIR__ . '/../uploads/' . $bucket . '/' . $path;
$destDir = dirname($destPath);
if (!is_dir($destDir) && !mkdir($destDir, 0755, true) && !is_dir($destDir)) {
    respond_error('Klasör oluşturulamadı.', 500);
}

if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    respond_error('Dosya kaydedilemedi.', 500);
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$publicUrl = "$scheme://$host/uploads/$bucket/$path";

respond(['path' => $path, 'publicUrl' => $publicUrl]);
