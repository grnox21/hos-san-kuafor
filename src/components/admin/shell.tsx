"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarClock,
  Users,
  Scissors,
  Clock,
  Ban,
  Image as ImageIcon,
  Settings,
  MessageCircle,
  BarChart3,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminRole } from "@/lib/supabase/types";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; roles: AdminRole[] };

const NAV: NavItem[] = [
  { href: "/admin", label: "Panel", icon: LayoutDashboard, roles: ["owner", "admin", "staff"] },
  { href: "/admin/appointments", label: "Randevular", icon: CalendarDays, roles: ["owner", "admin", "staff"] },
  { href: "/admin/calendar", label: "Takvim", icon: CalendarClock, roles: ["owner", "admin", "staff"] },
  { href: "/admin/customers", label: "Müşteriler", icon: Users, roles: ["owner", "admin"] },
  { href: "/admin/staff", label: "Ekip", icon: Users, roles: ["owner", "admin"] },
  { href: "/admin/services", label: "Hizmetler", icon: Scissors, roles: ["owner", "admin"] },
  { href: "/admin/hours", label: "Çalışma Saatleri", icon: Clock, roles: ["owner", "admin", "staff"] },
  { href: "/admin/blocked", label: "Kapalı Zamanlar", icon: Ban, roles: ["owner", "admin", "staff"] },
  { href: "/admin/gallery", label: "Galeri", icon: ImageIcon, roles: ["owner", "admin"] },
  { href: "/admin/settings", label: "Site Ayarları", icon: Settings, roles: ["owner", "admin"] },
  { href: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle, roles: ["owner", "admin"] },
  { href: "/admin/report", label: "Ciro Raporu", icon: BarChart3, roles: ["owner"] },
];

export function AdminShell({
  role,
  name,
  children,
}: {
  role: AdminRole;
  name: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((item) => item.roles.includes(role));

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
      {items.map((item) => {
        const active = pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));
        const ItemIcon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
              active ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
            )}
          >
            <ItemIcon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-neutral-50 font-sans text-neutral-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-neutral-200 bg-white lg:flex">
        <div className="border-b border-neutral-200 px-5 py-5">
          <p className="font-display text-lg text-neutral-900">San Coiffure</p>
          <p className="mt-0.5 text-xs uppercase tracking-wide text-neutral-400">Yönetim Paneli</p>
        </div>
        {nav}
        <div className="border-t border-neutral-200 p-4">
          <p className="truncate text-sm text-neutral-700">{name}</p>
          <p className="text-xs capitalize text-neutral-400">{role}</p>
          <button
            onClick={signOut}
            className="mt-3 flex items-center gap-2 text-xs text-neutral-500 hover:text-neutral-900"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} /> Çıkış yap
          </button>
        </div>
      </aside>

      {/* Mobile topbar + drawer */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
          <p className="font-display text-lg">San Coiffure</p>
          <button onClick={() => setOpen(true)} aria-label="Menüyü aç">
            <Menu className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </header>

        {open && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-72 flex-col bg-white shadow-xl flex">
              <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
                <p className="font-display text-lg">San Coiffure</p>
                <button onClick={() => setOpen(false)} aria-label="Menüyü kapat">
                  <X className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>
              {nav}
              <div className="border-t border-neutral-200 p-4">
                <button onClick={signOut} className="flex items-center gap-2 text-xs text-neutral-500">
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} /> Çıkış yap
                </button>
              </div>
            </div>
            <button
              aria-label="Kapat"
              className="flex-1 bg-black/40"
              onClick={() => setOpen(false)}
            />
          </div>
        )}

        <main className="flex-1 p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
