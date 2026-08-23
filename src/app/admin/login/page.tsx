"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "@/components/admin/login-form";

export default function AdminLoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [checking, setChecking] = useState(configured);

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => {
        if (!cancelled && user) router.replace("/admin");
        else if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [configured, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 font-sans">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-2xl text-neutral-900">San Coiffure</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-neutral-400">Yönetim Paneli</p>
        </div>
        {!configured ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
            <p className="font-medium">Supabase henüz yapılandırılmadı.</p>
            <p className="mt-2 text-amber-800">
              Yönetim paneli çalışmadan önce <code className="rounded bg-amber-100 px-1">.env.local</code> içine{" "}
              <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> ve{" "}
              <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> eklenmeli. Ayrıntılar
              için proje köküyle birlikte gelen <code className="rounded bg-amber-100 px-1">README.md</code>&apos;e
              bakın.
            </p>
          </div>
        ) : checking ? (
          <div className="rounded-md border border-neutral-200 bg-white p-6 text-center text-sm text-neutral-400">
            Yükleniyor…
          </div>
        ) : (
          <LoginForm />
        )}
      </div>
    </div>
  );
}
