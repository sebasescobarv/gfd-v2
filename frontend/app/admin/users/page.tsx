// app/admin/users/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMeApi } from "@/features/auth/me.api";
import { useUsersQuery } from "@/features/users/queries";
import type { User } from "@/features/users/api";

type SortKey = "id" | "name" | "email" | "rol" | "status";
type SortDir = "asc" | "desc";

export default function AdminUsersPage() {
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const me = await getMeApi();
        if (!mounted) return;

        if (me.rol !== "admin_gfd") {
          router.replace("/unauthorized");
          return;
        }
      } catch {
        // apiFetch ya maneja 401/403 con redirects
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  const usersQuery = useUsersQuery();

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<
    "all" | "admin_gfd" | "titular" | "operario"
  >("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    setSortDir("asc");
  }

  const filteredAndSorted = useMemo(() => {
    const list = (usersQuery.data ?? []) as User[];
    const query = q.trim().toLowerCase();

    const filtered = list.filter((u) => {
      const matchesRole = roleFilter === "all" ? true : u.rol === roleFilter;

      const matchesQuery =
        query.length === 0
          ? true
          : `${u.nombre1} ${u.apellido1} ${u.email}`
              .toLowerCase()
              .includes(query);

      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
          ? u.is_active
          : !u.is_active;

      return matchesRole && matchesQuery && matchesStatus;
    });

    const dir = sortDir === "asc" ? 1 : -1;

    const sorted = [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "id":
          return (a.id - b.id) * dir;

        case "name": {
          const an = `${a.nombre1} ${a.apellido1}`.toLowerCase();
          const bn = `${b.nombre1} ${b.apellido1}`.toLowerCase();
          return an.localeCompare(bn) * dir;
        }

        case "email":
          return a.email.toLowerCase().localeCompare(b.email.toLowerCase()) * dir;

        case "rol":
          return a.rol.localeCompare(b.rol) * dir;

        case "status": {
          const av = a.is_active ? 1 : 0;
          const bv = b.is_active ? 1 : 0;
          return (av - bv) * dir;
        }

        default:
          return 0;
      }
    });

    return sorted;
  }, [usersQuery.data, q, roleFilter, statusFilter, sortKey, sortDir]);

  const SortIndicator = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <span className="ml-1 text-neutral-300">↕</span>;
    return (
      <span className="ml-1 text-neutral-500">{sortDir === "asc" ? "↑" : "↓"}</span>
    );
  };

  const ThButton = ({
    k,
    children,
  }: {
    k: SortKey;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={() => toggleSort(k)}
      className="inline-flex items-center hover:text-neutral-800"
    >
      {children}
      <SortIndicator k={k} />
    </button>
  );

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Usuarios</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Administración de usuarios (solo admin_gfd).
          </p>
        </div>

        <Link
          href="/admin/users/new"
          className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
        >
          Crear usuario
        </Link>
      </div>

      {/* Filtros */}
      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Buscar (nombre o email)
            </label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ej: Juan, admin@gfd.local..."
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Rol
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="all">Todos</option>
              <option value="admin_gfd">admin_gfd</option>
              <option value="titular">titular</option>
              <option value="operario">operario</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Estado
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="all">Todos</option>
              <option value="active">Activo</option>
              <option value="inactive">Inactivo</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-6">
        {usersQuery.isLoading && (
          <p className="text-sm text-neutral-600">Cargando usuarios...</p>
        )}

        {usersQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Error cargando usuarios
            </p>
            <p className="mt-1 text-sm text-red-700">
              Revisá consola / backend. (401/403 redirigen automáticamente)
            </p>
          </div>
        )}

        {usersQuery.isSuccess && (
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 bg-neutral-50">
              <div className="text-sm text-neutral-700">
                Total:{" "}
                <span className="font-semibold text-neutral-900">
                  {filteredAndSorted.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => usersQuery.refetch()}
                className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
              >
                Actualizar
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-xs uppercase tracking-wide text-neutral-500 bg-white">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">
                      <ThButton k="id">ID</ThButton>
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      <ThButton k="name">Nombre</ThButton>
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      <ThButton k="email">Email</ThButton>
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      <ThButton k="rol">Rol</ThButton>
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      <ThButton k="status">Estado</ThButton>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-200">
                  {filteredAndSorted.map((u) => (
                    <tr key={u.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 text-neutral-700">{u.id}</td>
                      <td className="px-4 py-3 text-neutral-900 font-medium">
                        {u.nombre1} {u.apellido1}
                      </td>
                      <td className="px-4 py-3 text-neutral-700">{u.email}</td>
                      <td className="px-4 py-3 text-neutral-700">{u.rol}</td>
                      <td className="px-4 py-3">
                        {u.is_active ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-xs font-medium">
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200 px-2 py-0.5 text-xs font-medium">
                            Inactivo
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredAndSorted.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-6 text-center text-neutral-600"
                      >
                        No hay usuarios para mostrar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
