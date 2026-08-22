import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin/auth";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Yönetici Girişi" };

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 font-sans">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-2xl text-neutral-900">San Coiffure</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-neutral-400">Yönetim Paneli</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
