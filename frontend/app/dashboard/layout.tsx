// app/dashboard/layout.tsx
"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import BrandLogo from "@/shared/ui/BrandLogo";
import { getToken } from "@/shared/auth/token";
import { logoutAndRedirect } from "@/shared/auth/logout";
import { getMeApi, type MeResponse } from "@/features/auth/me.api";

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href;

  return (
    <Link
      href={href}
      className={[
        "block rounded-lg px-3 py-2 text-sm font-medium",
        active
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
          : "text-neutral-700 hover:bg-neutral-100",
      ].join(" ")}
    >
      {label}
    </Link>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let mounted = true;

    (async () => {
      try {
        const data = await getMeApi();
        if (mounted) setMe(data);
      } catch {
        // apiFetch ya maneja 401/403 con redirects
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  const links = useMemo(() => {
    const base = [{ href: "/dashboard", label: "Inicio" }];

    if (me?.rol === "admin_gfd") {
      base.push({ href: "/admin/users", label: "Usuarios" });
      base.push({ href: "/admin/operarios", label: "Operarios" });
      base.push({ href: "/admin/titulos-mineros", label: "Títulos mineros" });
      base.push({ href: "/admin/minerales", label: "Minerales" });
      base.push({ href: "/admin/produccion", label: "Producción" });
      base.push({ href: "/admin/dashboard/produccion", label: "Dashboard producción" });
      base.push({ href: "/admin/geovisor", label: "Geovisor" });
    }

    if (me?.rol === "titular") {
      base.push({ href: "/dashboard/titulos-mineros", label: "Mis títulos mineros" });
      base.push({ href: "/dashboard/operarios", label: "Operarios" });
      base.push({ href: "/dashboard/produccion", label: "Producción" });
      base.push({ href: "/dashboard/dashboard-produccion", label: "Dashboard producción" });
      base.push({ href: "/dashboard/geovisor", label: "Geovisor" });
    }

    if (me?.rol === "operario") {
      base.push({ href: "/operarios/perfil", label: "Mi perfil" });
      base.push({ href: "/operarios/produccion", label: "Registrar producción" });
    }

    return base;
  }, [me?.rol]);

  return (
    <div className="min-h-screen bg-[#f6f7f9]">
      <header className="h-16 bg-white border-b border-neutral-200">
        <div className="h-full max-w-7xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-8 w-auto" />
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-sm font-semibold text-neutral-900">GFD</span>
              <span className="text-xs text-neutral-600">
                Asistencia a la producción minera
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {me ? (
              <div className="hidden md:block text-right">
                <div className="text-sm font-medium text-neutral-900">
                  {me.nombre1} {me.apellido1}
                </div>
                <div className="text-xs text-neutral-600">{me.rol}</div>
              </div>
            ) : (
              <div className="hidden md:block text-sm text-neutral-600">
                Cargando...
              </div>
            )}

            <button
              type="button"
              onClick={logoutAndRedirect}
              className="inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
          <aside className="rounded-xl bg-white border border-neutral-200 p-3 h-fit">
            <nav className="space-y-1">
              {links.map((l) => (
                <NavLink key={l.href} href={l.href} label={l.label} />
              ))}
            </nav>
          </aside>

          <section className="rounded-xl bg-white border border-neutral-200">
            {children}
          </section>
        </div>
      </div>
    </div>
  );
} 