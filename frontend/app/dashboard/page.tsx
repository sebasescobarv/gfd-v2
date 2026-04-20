"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMeApi, type MeResponse } from "@/features/auth/me.api";
import { apiFetch } from "@/shared/api/client";

// ─── Types ────────────────────────────────────────────────────────────────────

type TituloItem = {
  id: number;
  placa_mina: string;
  nombre_proyecto: string | null;
  lat: number | null;
  lng: number | null;
  fecha_expiracion: string | null;
};

type UserItem = {
  id: number;
  rol: "admin_gfd" | "titular" | "operario";
  is_active: boolean;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(iso);
  exp.setHours(0, 0, 0, 0);
  return Math.round((exp.getTime() - today.getTime()) / 86_400_000);
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// ─── Small UI pieces ──────────────────────────────────────────────────────────

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="border-b border-neutral-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-neutral-700">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function StatBadge({
  label,
  value,
  color = "neutral",
}: {
  label: string;
  value: number;
  color?: "neutral" | "emerald" | "blue" | "violet";
}) {
  const colors = {
    neutral: "bg-neutral-100 text-neutral-700",
    emerald: "bg-emerald-100 text-emerald-700",
    blue: "bg-blue-100 text-blue-700",
    violet: "bg-violet-100 text-violet-700",
  };
  return (
    <div className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3">
      <span className="text-sm text-neutral-600">{label}</span>
      <span
        className={`rounded-full px-3 py-0.5 text-sm font-semibold ${colors[color]}`}
      >
        {value}
      </span>
    </div>
  );
}

function NavCard({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  return (
    <Link href={href} className="block">
      <div className="rounded-xl border border-neutral-200 bg-white p-4 hover:bg-neutral-50 transition shadow-sm">
        <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
        <p className="mt-1 text-sm text-neutral-600">{description}</p>
      </div>
    </Link>
  );
}

// ─── Admin widgets ────────────────────────────────────────────────────────────

function TitulosVencimientoWidget({ titulos }: { titulos: TituloItem[] }) {
  const proximos = titulos
    .filter((t) => {
      if (!t.fecha_expiracion) return false;
      const d = daysUntil(t.fecha_expiracion);
      return d >= 0 && d <= 90;
    })
    .map((t) => ({ ...t, dias: daysUntil(t.fecha_expiracion!) }))
    .sort((a, b) => a.dias - b.dias);

  if (proximos.length === 0) {
    return (
      <SectionCard title="Títulos próximos a vencer (90 días)">
        <p className="text-sm text-neutral-400">
          Ningún título vence en los próximos 90 días.
        </p>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title={`Títulos próximos a vencer (90 días) — ${proximos.length}`}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-left text-xs font-medium text-neutral-500">
              <th className="px-3 py-2">Placa</th>
              <th className="px-3 py-2">Proyecto</th>
              <th className="px-3 py-2">Vence</th>
              <th className="px-3 py-2 text-right">Días restantes</th>
            </tr>
          </thead>
          <tbody>
            {proximos.map((t) => {
              const isRed = t.dias < 30;
              return (
                <tr
                  key={t.id}
                  className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                >
                  <td className="px-3 py-2 font-medium text-neutral-800">
                    <Link
                      href={`/admin/titulos-mineros/${t.id}`}
                      className="hover:underline"
                    >
                      {t.placa_mina}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-neutral-600">
                    {t.nombre_proyecto ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-neutral-600">
                    {fmtDate(t.fecha_expiracion!)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        isRed
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {t.dias}d
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

function UsuariosPorRolWidget({ users }: { users: UserItem[] }) {
  const counts = users.reduce(
    (acc, u) => {
      acc[u.rol] = (acc[u.rol] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <SectionCard title="Usuarios por rol">
      <div className="space-y-2">
        <StatBadge
          label="Administradores GFD"
          value={counts["admin_gfd"] ?? 0}
          color="violet"
        />
        <StatBadge
          label="Titulares"
          value={counts["titular"] ?? 0}
          color="blue"
        />
        <StatBadge
          label="Operarios"
          value={counts["operario"] ?? 0}
          color="emerald"
        />
        <div className="mt-1 border-t border-neutral-100 pt-2">
          <StatBadge
            label="Total usuarios"
            value={users.length}
            color="neutral"
          />
        </div>
      </div>
    </SectionCard>
  );
}

function TitulosSinCoordenadasWidget({ titulos }: { titulos: TituloItem[] }) {
  const sinCoords = titulos.filter((t) => t.lat == null || t.lng == null);

  return (
    <SectionCard
      title={`Títulos sin coordenadas — ${sinCoords.length}`}
    >
      {sinCoords.length === 0 ? (
        <p className="text-sm text-neutral-400">
          Todos los títulos tienen coordenadas registradas.
        </p>
      ) : (
        <>
          <p className="mb-3 text-xs text-neutral-500">
            Estos títulos no aparecerán en el geovisor hasta que se registren
            sus coordenadas.
          </p>
          <div className="flex flex-wrap gap-2">
            {sinCoords.map((t) => (
              <Link
                key={t.id}
                href={`/admin/titulos-mineros/${t.id}/edit`}
                className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                title={t.nombre_proyecto ?? undefined}
              >
                {t.placa_mina}
              </Link>
            ))}
          </div>
        </>
      )}
    </SectionCard>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [titulos, setTitulos] = useState<TituloItem[] | null>(null);
  const [users, setUsers] = useState<UserItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getMeApi();
        if (mounted) setMe(data);
      } catch {
        // apiFetch handles 401/403 redirects
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (me?.rol !== "admin_gfd") return;
    let mounted = true;
    setLoading(true);
    (async () => {
      try {
        const [t, u] = await Promise.all([
          apiFetch<TituloItem[]>("/titulos-mineros"),
          apiFetch<UserItem[]>("/users"),
        ]);
        if (mounted) {
          setTitulos(t);
          setUsers(u);
        }
      } catch {
        // handled by apiFetch
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [me?.rol]);

  const isAdmin = me?.rol === "admin_gfd";

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>
      <p className="mt-2 text-sm text-neutral-600">
        {me
          ? `Bienvenido, ${me.nombre1} ${me.apellido1} (${me.rol})`
          : "Cargando perfil..."}
      </p>

      {/* ── Admin widgets ── */}
      {isAdmin && (
        <div className="mt-6 space-y-6">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-xl bg-neutral-200"
                />
              ))}
            </div>
          ) : (
            <>
              {titulos && (
                <TitulosVencimientoWidget titulos={titulos} />
              )}

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {users && <UsuariosPorRolWidget users={users} />}
                {titulos && (
                  <TitulosSinCoordenadasWidget titulos={titulos} />
                )}
              </div>
            </>
          )}

          {/* Navigation cards */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">
              Accesos rápidos
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              <NavCard
                title="Administración"
                description="Gestión de usuarios, roles y auditoría."
                href="/admin/users"
              />
              <NavCard
                title="Títulos mineros"
                description="Listado y edición de todos los títulos."
                href="/admin/titulos-mineros"
              />
              <NavCard
                title="Dashboard producción"
                description="Análisis integral de producción por período."
                href="/admin/dashboard/produccion"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Titular view ── */}
      {me?.rol === "titular" && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <NavCard
            title="Títulos mineros"
            description="Visualización y gestión de títulos asignados."
            href="/dashboard/titulos-mineros"
          />
          <NavCard
            title="Producción"
            description="Seguimiento de reportes y novedades operativas."
            href="/dashboard/produccion"
          />
        </div>
      )}

      {/* ── Operario view ── */}
      {me?.rol === "operario" && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <NavCard
            title="Operación"
            description="Acceso a tareas operativas y reportes diarios."
            href="/operarios/produccion"
          />
        </div>
      )}

      {!me && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
          <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
        </div>
      )}
    </main>
  );
}
