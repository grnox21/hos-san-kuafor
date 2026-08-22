import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Yönetici Girişi" };

export default async function AdminLoginPage() {
  const configured = isSupabaseConfigured();
  const admin = configured ? await getCurrentAdmin() : null;
  if (admin) redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 font-sans">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-2xl text-neutral-900">San Coiffure</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-neutral-400">Yönetim Paneli</p>
        </div>
        {configured ? (
          <LoginForm />
        ) : (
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
        )}
      </div>
    </div>
  );
}
