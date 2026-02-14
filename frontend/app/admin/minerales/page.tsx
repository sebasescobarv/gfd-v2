"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { getMeApi } from "@/features/auth/me.api";

type MineralListOut = {
  id: number;
  nombre: string;
  is_active?: boolean;
};

type SortKey = "id" | "nombre";
type SortDir = "asc" | "desc";

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

export default function AdminMineralesPage() {
  const router = useRouter();

  React.useEffect(() => {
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

  const [includeInactive, setIncludeInactive] = React.useState(false);
  const [q, setQ] = React.useState("");

  const [sortKey, setSortKey] = React.useState<SortKey>("id");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    setSortDir("asc");
  }

  const token = getToken() ?? undefined;

  const query = useQuery({
    queryKey: ["minerales", { includeInactive }],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (includeInactive) qs.set("include_inactive", "true");

      const path =
        qs.toString().length > 0 ? `/minerales?${qs.toString()}` : `/minerales`;

      return apiFetch<MineralListOut[]>(path, { token });
    },
  });

  const error = isApiError(query.error) ? query.error : null;

  const filteredAndSorted = React.useMemo(() => {
    const list = query.data ?? [];
    const queryText = q.trim().toLowerCase();

    const filtered = list.filter((m) => {
      const matchesQuery =
        queryText.length === 0
          ? true
          : `${m.id} ${m.nombre}`.toLowerCase().includes(queryText);

      const matchesActive = includeInactive ? true : m.is_active !== false;

      return matchesQuery && matchesActive;
    });

    const dir = sortDir === "asc" ? 1 : -1;

    const sorted = [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "id":
          return (a.id - b.id) * dir;

        case "nombre":
          return a.nombre.toLowerCase().localeCompare(b.nombre.toLowerCase()) * dir;

        default:
          return 0;
      }
    });

    return sorted;
  }, [query.data, q, includeInactive, sortKey, sortDir]);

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
          <h1 className="text-2xl font-semibold text-neutral-900">Minerales</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Gestión del catálogo de minerales.
          </p>
        </div>

        <Link
          href="/admin/minerales/new"
          className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
        >
          Crear mineral
        </Link>
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-neutral-600">
              Buscar (id o nombre)
            </label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ej: 3, Oro, Carbón..."
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          <div className="flex items-end">
            <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-emerald-600"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
              />
              Incluir inactivos
            </label>

            <button
              type="button"
              className="ml-auto rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
              onClick={() => query.refetch()}
            >
              Actualizar
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6">
        {query.isLoading && (
          <p className="text-sm text-neutral-600">Cargando minerales...</p>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Error cargando minerales
            </p>
            <p className="mt-1 text-sm text-red-700">
              {error.kind === "Network"
                ? error.message
                : error.kind === "Validation"
                ? "Error de validación al consultar el endpoint."
                : `Error HTTP ${error.status}`}
            </p>
          </div>
        )}

        {query.data && !error && (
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
                      <ThButton k="nombre">Nombre</ThButton>
                    </th>
                    <th className="text-right font-semibold px-4 py-3">Acción</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-200">
                  {filteredAndSorted.map((m) => (
                    <tr key={m.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 text-neutral-700">{m.id}</td>

                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/minerales/${m.id}`}
                          className="font-medium text-emerald-700 hover:underline"
                        >
                          {m.nombre}
                        </Link>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/minerales/${m.id}`}
                          className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
                        >
                          Ver
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {filteredAndSorted.length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-6 text-center text-neutral-600"
                      >
                        No hay minerales para mostrar.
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
