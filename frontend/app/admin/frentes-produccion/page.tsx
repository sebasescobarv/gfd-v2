"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Suspense } from "react";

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

function PageContent() {
  const router = useRouter();
  const sp = useSearchParams();

  const idTituloMineroParam = sp.get("id_titulo_minero");
  const includeInactiveParam = sp.get("include_inactive");

  const [idTituloMinero, setIdTituloMinero] = React.useState<string>(idTituloMineroParam ?? "");
  const [includeInactive, setIncludeInactive] = React.useState<boolean>(includeInactiveParam === "true");
  const [sortKey, setSortKey] = React.useState<SortKey>("id");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");
  const [authChecked, setAuthChecked] = React.useState(false);

  React.useEffect(() => {
    const token = getToken();
    if (!token) { router.replace("/login"); return; }
    let mounted = true;
    (async () => {
      try {
        const me = await getMeApi();
        if (!mounted) return;
        if (me?.rol !== "admin_gfd") { router.replace("/unauthorized"); return; }
        setAuthChecked(true);
      } catch { return; }
    })();
    return () => { mounted = false; };
  }, [router]);

  const { data: titulos } = useQuery({
    queryKey: ["titulos-mineros", { include_inactive: true }],
    enabled: authChecked,
    queryFn: async () => {
      const token = getToken();
      return apiFetch<TituloMineroListOut[]>("/titulos-mineros?include_inactive=true", { method: "GET", token: token ?? undefined });
    },
  });

  const tituloById = React.useMemo(() => {
    const m = new Map<number, TituloMineroListOut>();
    (titulos ?? []).forEach((t) => m.set(t.id, t));
    return m;
  }, [titulos]);

  const queryKey = React.useMemo(() => ["frentes-produccion", { id_titulo_minero: idTituloMinero || null, include_inactive: includeInactive }], [idTituloMinero, includeInactive]);

  const { data: frentes, isLoading, error, isFetching } = useQuery({
    queryKey,
    enabled: authChecked,
    queryFn: async () => {
      const token = getToken();
      const params = new URLSearchParams();
      if (idTituloMinero.trim() !== "") params.set("id_titulo_minero", idTituloMinero.trim());
      if (includeInactive) params.set("include_inactive", "true");
      const qs = params.toString();
      return apiFetch<FrenteProduccionListOut[]>(`/frentes-produccion${qs ? `?${qs}` : ""}`, { method: "GET", token: token ?? undefined });
    },
  });

  const sorted = React.useMemo(() => {
    const rows = [...(frentes ?? [])];
    rows.sort((a, b) => {
      const av = a[sortKey]; const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") return sortDir === "asc" ? av - bv : bv - av;
      const as = String(av ?? ""); const bs = String(bv ?? "");
      return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
    return rows;
  }, [frentes, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }

  function applyFilters() {
    const params = new URLSearchParams();
    if (idTituloMinero.trim() !== "") params.set("id_titulo_minero", idTituloMinero.trim());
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

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? (sortDir === "asc" ? " ↑" : " ↓") : " ↕";

  return (
    <main className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-neutral-800">Frentes de producción</h1>
        <Link href="/admin/frentes-produccion/new" className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800">
          + Nuevo frente
        </Link>
      </div>

      <div className="rounded-xl border bg-white p-4 space-y-3">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-neutral-600">Título minero</label>
            <select
              className="rounded-lg border px-3 py-2 text-sm"
              value={idTituloMinero}
              onChange={(e) => setIdTituloMinero(e.target.value)}
            >
              <option value="">Todos</option>
              {(titulos ?? []).map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.placa_mina} — {t.municipio ?? t.departamento ?? `ID ${t.id}`}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
            Incluir inactivos
          </label>
          <button onClick={applyFilters} className="rounded-lg bg-neutral-800 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">
            Filtrar
          </button>
        </div>
      </div>

      <div className="rounded-xl border bg-white overflow-x-auto">
        {isLoading || isFetching ? (
          <p className="p-6 text-sm text-neutral-500">Cargando frentes…</p>
        ) : error ? (
          <p className="p-6 text-sm text-red-600">Error al cargar frentes de producción.</p>
        ) : sorted.length === 0 ? (
          <p className="p-6 text-sm text-neutral-500">No hay frentes de producción registrados.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold text-neutral-500 uppercase">
              <tr>
                {(["id", "nombre", "id_titulo_minero", "lat", "lng"] as SortKey[]).map((k) => (
                  <th key={k} className="px-4 py-3 text-left cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort(k)}>
                    {k === "id_titulo_minero" ? "Título minero" : k.charAt(0).toUpperCase() + k.slice(1)}
                    <SortIcon k={k} />
                  </th>
                ))}
                <th className="px-4 py-3 text-left">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {sorted.map((f) => {
                const titulo = tituloById.get(f.id_titulo_minero);
                return (
                  <tr key={f.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3 text-neutral-700">{f.id}</td>
                    <td className="px-4 py-3 font-medium text-neutral-800">{f.nombre}</td>
                    <td className="px-4 py-3 text-neutral-600">
                      {titulo ? `${titulo.placa_mina}` : `ID ${f.id_titulo_minero}`}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{f.lat}</td>
                    <td className="px-4 py-3 text-neutral-600">{f.lng}</td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/frentes-produccion/${f.id}`} className="text-green-700 hover:underline text-xs font-medium">
                        Ver detalle
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6">Cargando…</div>}>
      <PageContent />
    </Suspense>
  );
}
