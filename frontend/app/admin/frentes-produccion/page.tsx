"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { getMeApi } from "@/features/auth/me.api";

type FrenteProduccionListOut = {
  id: number;
  id_titulo_minero: number;
  nombre: string;
  lat: number;
  lng: number;
};

type TituloMineroListOut = {
  id: number;
  placa_mina: string;
  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
};

type SortKey = keyof FrenteProduccionListOut;
type SortDir = "asc" | "desc";

export default function Page() {
  const router = useRouter();
  const sp = useSearchParams();

  // filtros desde querystring
  const idTituloMineroParam = sp.get("id_titulo_minero");
  const includeInactiveParam = sp.get("include_inactive");

  const [idTituloMinero, setIdTituloMinero] = React.useState<string>(
    idTituloMineroParam ?? ""
  );
  const [includeInactive, setIncludeInactive] = React.useState<boolean>(
    includeInactiveParam === "true"
  );

  const [sortKey, setSortKey] = React.useState<SortKey>("id");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  const [authChecked, setAuthChecked] = React.useState(false);

  React.useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let mounted = true;

    (async () => {
      try {
        const me = await getMeApi();
        if (!mounted) return;

        if (me?.rol !== "admin_gfd") {
          router.replace("/unauthorized");
          return;
        }

        setAuthChecked(true);
      } catch {
        return;
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  // ✅ Cargamos títulos mineros para mostrar "placa_mina" en la tabla
  const { data: titulos } = useQuery({
    queryKey: ["titulos-mineros", { include_inactive: true }],
    enabled: authChecked,
    queryFn: async () => {
      const token = getToken();
      // include_inactive=true para que el nombre salga aunque el título esté inactivo
      return apiFetch<TituloMineroListOut[]>(
        "/titulos-mineros?include_inactive=true",
        {
          method: "GET",
          token: token ?? undefined,
        }
      );
    },
  });

  const tituloById = React.useMemo(() => {
    const m = new Map<number, TituloMineroListOut>();
    (titulos ?? []).forEach((t) => m.set(t.id, t));
    return m;
  }, [titulos]);

  const queryKey = React.useMemo(() => {
    return [
      "frentes-produccion",
      {
        id_titulo_minero: idTituloMinero || null,
        include_inactive: includeInactive,
      },
    ];
  }, [idTituloMinero, includeInactive]);

  const { data: frentes, isLoading, error, refetch, isFetching } = useQuery({
    queryKey,
    enabled: authChecked,
    queryFn: async () => {
      const token = getToken();

      const params = new URLSearchParams();
      if (idTituloMinero.trim() !== "")
        params.set("id_titulo_minero", idTituloMinero.trim());
      if (includeInactive) params.set("include_inactive", "true");

      const qs = params.toString();

      return apiFetch<FrenteProduccionListOut[]>(
        `/frentes-produccion${qs ? `?${qs}` : ""}`,
        {
          method: "GET",
          token: token ?? undefined,
        }
      );
    },
  });

  const sorted = React.useMemo(() => {
    const rows = [...(frentes ?? [])];
    rows.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];

      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }

      const as = String(av ?? "");
      const bs = String(bv ?? "");
      return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
    return rows;
  }, [frentes, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function applyFilters() {
    const params = new URLSearchParams();
    if (idTituloMinero.trim() !== "")
      params.set("id_titulo_minero", idTituloMinero.trim());
    if (includeInactive) params.set("include_inactive", "true");

    const qs = params.toString();
    router.replace(`/admin/frentes-produccion${qs ? `?${qs}` : ""}`);
  }

  if (!authChecked) {
    return (
      <main className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <p className="text-sm text-neutral-600">Cargando…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">
            Frentes de producción
          </h1>
          <p className="text-sm text-neutral-600">
            Gestión de frentes (crear, ver, editar y desactivar).
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            disabled={isFetching}
          >
            {isFetching ? "Actualizando…" : "Actualizar"}
          </button>

          <Link
            href="/admin/frentes-produccion/new"
            className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Crear frente
          </Link>
        </div>
      </div>

      <div className="rounded-xl border bg-white p-4">
        {/* Filtros */}
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-neutral-700">
                ID título minero
              </label>
              <input
                value={idTituloMinero}
                onChange={(e) => setIdTituloMinero(e.target.value)}
                inputMode="numeric"
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-emerald-500 md:w-56"
                placeholder="Ej: 12"
              />
            </div>

            <label className="flex items-center gap-2 pt-6 text-sm text-neutral-700 md:pt-0">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
              />
              Incluir inactivos
            </label>

            <button
              type="button"
              onClick={applyFilters}
              className="inline-flex items-center rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            >
              Aplicar
            </button>
          </div>

          <div className="text-sm text-neutral-600">
            Total:{" "}
            <span className="font-medium text-neutral-900">{sorted.length}</span>
          </div>
        </div>

        {/* Error */}
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            Error cargando frentes de producción.
          </div>
        ) : null}

        {/* Tabla */}
        <div className="overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-0">
            <thead>
              <tr className="text-left text-xs font-semibold text-neutral-600">
                <th
                  className="cursor-pointer border-b px-3 py-2 hover:text-neutral-900"
                  onClick={() => toggleSort("id")}
                >
                  ID{" "}
                  {sortKey === "id" ? (sortDir === "asc" ? "▲" : "▼") : null}
                </th>

                {/* ✅ Cambiamos la columna a "Título minero" mostrando placa_mina */}
                <th className="border-b px-3 py-2">Título minero</th>

                <th
                  className="cursor-pointer border-b px-3 py-2 hover:text-neutral-900"
                  onClick={() => toggleSort("nombre")}
                >
                  Nombre{" "}
                  {sortKey === "nombre"
                    ? sortDir === "asc"
                      ? "▲"
                      : "▼"
                    : null}
                </th>
                <th
                  className="cursor-pointer border-b px-3 py-2 hover:text-neutral-900"
                  onClick={() => toggleSort("lat")}
                >
                  Lat{" "}
                  {sortKey === "lat" ? (sortDir === "asc" ? "▲" : "▼") : null}
                </th>
                <th
                  className="cursor-pointer border-b px-3 py-2 hover:text-neutral-900"
                  onClick={() => toggleSort("lng")}
                >
                  Lng{" "}
                  {sortKey === "lng" ? (sortDir === "asc" ? "▲" : "▼") : null}
                </th>
                <th className="border-b px-3 py-2">Acciones</th>
              </tr>
            </thead>

            <tbody className="text-sm text-neutral-900">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-6 text-center text-neutral-600"
                  >
                    Cargando…
                  </td>
                </tr>
              ) : sorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-6 text-center text-neutral-600"
                  >
                    No hay frentes para mostrar.
                  </td>
                </tr>
              ) : (
                sorted.map((f) => {
                  const t = tituloById.get(f.id_titulo_minero);

                  return (
                    <tr key={f.id} className="border-b last:border-b-0">
                      <td className="px-3 py-2">{f.id}</td>

                      <td className="px-3 py-2">
                        {t ? (
                          <div className="leading-tight">
                            <div className="font-medium text-neutral-900">
                              {t.placa_mina}
                            </div>
                            <div className="text-xs text-neutral-600">
                              ID: {t.id}
                              {t.departamento ? ` — ${t.departamento}` : ""}
                              {t.municipio ? ` / ${t.municipio}` : ""}
                            </div>
                          </div>
                        ) : (
                          <span className="text-neutral-700">
                            ID: {f.id_titulo_minero}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-2">{f.nombre}</td>
                      <td className="px-3 py-2">{f.lat}</td>
                      <td className="px-3 py-2">{f.lng}</td>
                      <td className="px-3 py-2">
                        <Link
                          href={`/admin/frentes-produccion/${f.id}`}
                          className="inline-flex items-center rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-900 hover:bg-neutral-50"
                        >
                          Ver
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
