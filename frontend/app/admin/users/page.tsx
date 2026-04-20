// app/admin/users/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMeApi } from "@/features/auth/me.api";
import { useUsersQuery, useUpdateUserMutation } from "@/features/users/queries";
import type { User } from "@/features/users/api";

type SortKey = "id" | "name" | "email" | "rol" | "status";
type SortDir = "asc" | "desc";

type EditForm = {
  nombre1: string;
  nombre2: string;
  apellido1: string;
  apellido2: string;
  numero_documento: string;
  email: string;
  is_active: boolean;
};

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
  const updateUser = useUpdateUserMutation();

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<
    "all" | "admin_gfd" | "titular" | "operario"
  >("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  // Modal state
  const [editUser, setEditUser] = useState<User | null>(null);
  const [form, setForm] = useState<EditForm>({
    nombre1: "",
    nombre2: "",
    apellido1: "",
    apellido2: "",
    numero_documento: "",
    email: "",
    is_active: true,
  });
  const [editError, setEditError] = useState<string | null>(null);

  function openEdit(u: User) {
    setEditUser(u);
    setForm({
      nombre1: u.nombre1,
      nombre2: u.nombre2 ?? "",
      apellido1: u.apellido1,
      apellido2: u.apellido2 ?? "",
      numero_documento: u.numero_documento,
      email: u.email,
      is_active: u.is_active,
    });
    setEditError(null);
  }

  function closeEdit() {
    setEditUser(null);
    setEditError(null);
  }

  async function handleSubmitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editUser) return;

    setEditError(null);
    try {
      await updateUser.mutateAsync({
        userId: editUser.id,
        data: {
          nombre1: form.nombre1 || undefined,
          nombre2: form.nombre2 || null,
          apellido1: form.apellido1 || undefined,
          apellido2: form.apellido2 || null,
          numero_documento: form.numero_documento || undefined,
          email: form.email || undefined,
          is_active: form.is_active,
        },
      });
      closeEdit();
    } catch (err: any) {
      if (err?.kind === "Validation") {
        const msgs = Object.values(err.fieldErrors as Record<string, string[]>)
          .flat()
          .join(", ");
        setEditError(msgs || "Error de validación");
      } else if (err?.data?.detail) {
        setEditError(String(err.data.detail));
      } else {
        setEditError("Error al guardar cambios");
      }
    }
  }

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
                    <th className="text-left font-semibold px-4 py-3">
                      Acciones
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
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin/users/${u.id}`}
                            className="rounded-lg px-2 py-1 text-xs font-medium border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                          >
                            Ver
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="rounded-lg px-2 py-1 text-xs font-medium border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            Editar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredAndSorted.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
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

      {/* Modal de edición */}
      {editUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEdit();
          }}
        >
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <h2 className="text-base font-semibold text-neutral-900">
                Editar usuario #{editUser.id}
              </h2>
              <button
                type="button"
                onClick={closeEdit}
                className="text-neutral-400 hover:text-neutral-600 text-xl leading-none"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Primer nombre <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    value={form.nombre1}
                    onChange={(e) => setForm((f) => ({ ...f, nombre1: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Segundo nombre
                  </label>
                  <input
                    value={form.nombre2}
                    onChange={(e) => setForm((f) => ({ ...f, nombre2: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Primer apellido <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    value={form.apellido1}
                    onChange={(e) => setForm((f) => ({ ...f, apellido1: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Segundo apellido
                  </label>
                  <input
                    value={form.apellido2}
                    onChange={(e) => setForm((f) => ({ ...f, apellido2: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Número de documento <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={form.numero_documento}
                  onChange={(e) => setForm((f) => ({ ...f, numero_documento: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Estado
                </label>
                <select
                  value={form.is_active ? "active" : "inactive"}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, is_active: e.target.value === "active" }))
                  }
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  <option value="active">Activo</option>
                  <option value="inactive">Inactivo</option>
                </select>
              </div>

              {editError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeEdit}
                  className="rounded-lg px-4 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updateUser.isPending}
                  className="rounded-lg px-4 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {updateUser.isPending ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
