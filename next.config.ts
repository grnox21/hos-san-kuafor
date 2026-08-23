import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: produces plain HTML/CSS/JS in `out/` — no Node.js
  // server required at all, so it can be uploaded straight to a plain
  // PHP/HTML host's public_html. Trade-off: no Server Actions, API routes,
  // or middleware — the whole admin dashboard and booking flow were moved
  // to call Supabase directly from the browser (see src/lib/admin/actions/*
  // and src/lib/booking/actions.ts) so they still work without a server;
  // RLS in supabase/migrations/0001_init.sql is what actually enforces
  // access, same as before.
  output: "export",
  // Next's built-in image optimizer needs a live server to resize images
  // on request — unavailable in a static export. next/image still works,
  // it just serves the original file unresized.
  images: { unoptimized: true },
};

export default nextConfig;
