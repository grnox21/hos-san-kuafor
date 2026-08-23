/** Builds a public URL for a file previously uploaded via createClient().storage — see hostinger-backend/api/upload.php (writes into ../uploads/<bucket>/<path>, served back out as a plain static file by Apache, a public sibling of the api/ folder). */
export function getPublicStorageUrl(bucket: string, path: string) {
  return `/uploads/${bucket}/${path}`;
}
