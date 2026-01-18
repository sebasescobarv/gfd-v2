// app/admin/users/page.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getMeApi } from "@/features/auth/me.api";
import { useUsersQuery } from "@/features/users/queries";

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

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Usuarios</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Administración de usuarios (solo admin_gfd).
          </p>
        </div>

        <button
          type="button"
          disabled
          className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white opacity-60 cursor-not-allowed"
          title="Próximamente"
        >
          Crear usuario
        </button>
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
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 bg-neutral-50">
              <div className="text-sm text-neutral-700">
                Total:{" "}
                <span className="font-semibold text-neutral-900">
                  {usersQuery.data.length}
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
                <thead className="text-neutral-600">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">ID</th>
                    <th className="text-left font-semibold px-4 py-3">Nombre</th>
                    <th className="text-left font-semibold px-4 py-3">Email</th>
                    <th className="text-left font-semibold px-4 py-3">Rol</th>
                    <th className="text-left font-semibold px-4 py-3">Estado</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-200">
                  {usersQuery.data.map((u) => (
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

                  {usersQuery.data.length === 0 && (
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
