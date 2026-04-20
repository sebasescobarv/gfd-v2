"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type TituloMineroListOut = {
  id: number;
  placa_mina: string;
  nombre_proyecto: string | null;
  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
  id_titular: number | null;
  nombre_titular: string | null;
};

type MineralOut = {
  id: number;
  nombre: string;
};

type SortKey = "id" | "placa" | "departamento" | "municipio" | "titular";
type SortDir = "asc" | "desc";

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

export default function AdminTitulosMinerosPage() {
  const [includeInactive, setIncludeInactive] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [titularFilter, setTitularFilter] = React.useState("");
  const [departamentoFilter, setDepartamentoFilter] = React.useState<string>("all");
  const [municipioFilter, setMunicipioFilter] = React.useState<string>("all");
  const [mineralFilter, setMineralFilter] = React.useState<string>("all");
  const [sortKey, setSortKey] = React.useState<SortKey>("id");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) { setSortDir((d) => (d === "asc" ? "desc" : "asc")); return; }
    setSortKey(nextKey); setSortDir("asc");
  }

  const token = getToken() ?? undefined;

  const query = useQuery({
    queryKey: ["titulos-mineros", { includeInactive }],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (includeInactive) qs.set("include_inactive", "true");
      const path = qs.toString().length > 0 ? `/titulos-mineros?${qs.toString()}` : `/titulos-mineros`;
      return apiFetch<TituloMineroListOut[]>(path, { token });
    },
  });

  const mineralesQuery = useQuery({
    queryKey: ["minerales"],
    queryFn: async () => apiFetch<MineralOut[]>("/minerales", { token }),
  });

  const [mineralesByTitulo, setMineralesByTitulo] = React.useState<Record<number, MineralOut[]>>({});

  React.useEffect(() => {
    if (!query.data || query.data.length === 0) return;
    const fetchAll = async () => {
      const results = await Promise.all(
        query.data.map(async (t) => {
          try {
            const mins = await apiFetch<MineralOut[]>(`/titulos-mineros/${t.id}/minerales`, { token });
            return { id: t.id, minerales: mins };
          } catch {
            return { id: t.id, minerales: [] };
          }
        })
      );
      const map: Record<number, MineralOut[]> = {};
      results.forEach(({ id, minerales }) => { map[id] = minerales; });
      setMineralesByTitulo(map);
    };
    fetchAll();
  }, [query.data]);

  const departamentoOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const t of query.data ?? []) { if (t.departamento?.trim()) set.add(t.departamento.trim()); }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const municipioOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const t of query.data ?? []) { if (t.municipio?.trim()) set.add(t.municipio.trim()); }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const todosLosMinerales = mineralesQuery.data ?? [];

  const filteredAndSorted = React.useMemo(() => {
    const list = query.data ?? [];
    const queryText = q.trim().toLowerCase();
    const titularText = titularFilter.trim().toLowerCase();
    const filtered = list.filter((t) => {
      const matchesQuery = queryText.length === 0 ? true :
        `${t.id} ${t.placa_mina} ${t.nombre_proyecto ?? ""} ${t.departamento ?? ""} ${t.municipio ?? ""}`.toLowerCase().includes(queryText);
      const matchesTitular = titularText.length === 0 ? true :
        (t.nombre_titular ?? "").toLowerCase().includes(titularText);
      const matchesDept = departamentoFilter === "all" ? true : (t.departamento ?? "") === departamentoFilter;
      const matchesMun = municipioFilter === "all" ? true : (t.municipio ?? "") === municipioFilter;
      const matchesMineral = mineralFilter === "all" ? true :
        (mineralesByTitulo[t.id] ?? []).some((m) => String(m.id) === mineralFilter);
      return matchesQuery && matchesTitular && matchesDept && matchesMun && matchesMineral;
    });
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "id": return (a.id - b.id) * dir;
        case "placa": return a.placa_mina.toLowerCase().localeCompare(b.placa_mina.toLowerCase()) * dir;
        case "departamento": return (a.departamento ?? "").toLowerCase().localeCompare((b.departamento ?? "").toLowerCase()) * dir;
        case "municipio": return (a.municipio ?? "").toLowerCase().localeCompare((b.municipio ?? "").toLowerCase()) * dir;
        case "titular": return (a.nombre_titular ?? "").toLowerCase().localeCompare((b.nombre_titular ?? "").toLowerCase()) * dir;
        default: return 0;
      }
    });
  }, [query.data, q, titularFilter, departamentoFilter, municipioFilter, mineralFilter, mineralesByTitulo, sortKey, sortDir]);

  const SortIndicator = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <span className="ml-1 text-neutral-300">↕</span>;
    return <span className="ml-1 text-neutral-500">{sortDir === "asc" ? "↑" : "↓"}</span>;
  };

  const ThButton = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
    <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center hover:text-neutral-800">
      {children}<SortIndicator k={k} />
    </button>
  );

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Títulos mineros</h1>
          <p className="mt-2 text-sm text-neutral-600">Listado de títulos registrados en el sistema.</p>
        </div>
        <Link href="/admin/titulos-mineros/new" className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700">
          Crear título
        </Link>
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-neutral-600">Buscar (id, placa, nombre, departamento o municipio)</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej: 12, ABC-123, Mina Esperanza..." className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600">Titular</label>
            <input value={titularFilter} onChange={(e) => setTitularFilter(e.target.value)} placeholder="Buscar titular..." className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600">Departamento</label>
            <select value={departamentoFilter} onChange={(e) => setDepartamentoFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm">
              <option value="all">Todos</option>
              {departamentoOptions.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600">Municipio</label>
            <select value={municipioFilter} onChange={(e) => setMunicipioFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm">
              <option value="all">Todos</option>
              {municipioOptions.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600">Mineral</label>
            <select value={mineralFilter} onChange={(e) => setMineralFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm">
              <option value="all">Todos</option>
              {todosLosMinerales.map((m) => <option key={m.id} value={String(m.id)}>{m.nombre}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-6">
        {query.data && (
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
            <div className="px-4 py-3 border-b bg-neutral-50 text-sm">
              Total: <b>{filteredAndSorted.length}</b>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-xs uppercase text-neutral-500 bg-white">
                  <tr>
                    <th className="px-4 py-3 text-left"><ThButton k="id">ID</ThButton></th>
                    <th className="px-4 py-3 text-left"><ThButton k="placa">Placa mina</ThButton></th>
                    <th className="px-4 py-3 text-left">Nombre mina</th>
                    <th className="px-4 py-3 text-left"><ThButton k="titular">Titular</ThButton></th>
                    <th className="px-4 py-3 text-left"><ThButton k="departamento">Departamento</ThButton></th>
                    <th className="px-4 py-3 text-left"><ThButton k="municipio">Municipio</ThButton></th>
                    <th className="px-4 py-3 text-left">Minerales</th>
                    <th className="px-4 py-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredAndSorted.map((t) => (
                    <tr key={t.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3">{t.id}</td>
                      <td className="px-4 py-3 font-medium">
                        <Link href={`/admin/titulos-mineros/${t.id}`} className="hover:underline">{t.placa_mina}</Link>
                      </td>
                      <td className="px-4 py-3">{t.nombre_proyecto ?? "—"}</td>
                      <td className="px-4 py-3">{t.nombre_titular ?? "—"}</td>
                      <td className="px-4 py-3">{t.departamento ?? "—"}</td>
                      <td className="px-4 py-3">{t.municipio ?? "—"}</td>
                      <td className="px-4 py-3">
                        {(mineralesByTitulo[t.id] ?? []).length === 0 ? (
                          <span className="text-neutral-400 text-xs">Sin minerales</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {(mineralesByTitulo[t.id] ?? []).map((m) => (
                              <span key={m.id} className="rounded-full bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5">{m.nombre}</span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/admin/titulos-mineros/${t.id}`} className="rounded-lg px-3 py-2 text-sm border">Ver</Link>
                      </td>
                    </tr>
                  ))}
                  {filteredAndSorted.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-6 text-center">No hay títulos.</td></tr>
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
