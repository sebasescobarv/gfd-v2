"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type TituloMineroListOut = {
  id: number;
  placa_mina: string;
  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
};

type SortKey = "id" | "placa" | "departamento" | "municipio";
type SortDir = "asc" | "desc";

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

export default function TitularTitulosMinerosPage() {
  const [includeInactive, setIncludeInactive] = React.useState(false);

  const [q, setQ] = React.useState("");
  const [departamentoFilter, setDepartamentoFilter] =
    React.useState<string>("all");
  const [municipioFilter, setMunicipioFilter] = React.useState<string>("all");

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
    queryKey: ["titulos-mineros-titular", { includeInactive }],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (includeInactive) qs.set("include_inactive", "true");

      const path =
        qs.toString().length > 0
          ? `/titulos-mineros?${qs.toString()}`
          : `/titulos-mineros`;

      return apiFetch<TituloMineroListOut[]>(path, { token });
    },
  });

  const error = isApiError(query.error) ? query.error : null;

  const departamentoOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const t of query.data ?? []) {
      if (t.departamento && t.departamento.trim())
        set.add(t.departamento.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const municipioOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const t of query.data ?? []) {
      if (t.municipio && t.municipio.trim()) set.add(t.municipio.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const filteredAndSorted = React.useMemo(() => {
    const list = query.data ?? [];
    const queryText = q.trim().toLowerCase();

    const filtered = list.filter((t) => {
      const matchesQuery =
        queryText.length === 0
          ? true
          : `${t.id} ${t.placa_mina} ${t.departamento ?? ""} ${t.municipio ?? ""}`
              .toLowerCase()
              .includes(queryText);

      const matchesDept =
        departamentoFilter === "all"
          ? true
          : (t.departamento ?? "") === departamentoFilter;

      const matchesMun =
        municipioFilter === "all"
          ? true
          : (t.municipio ?? "") === municipioFilter;

      return matchesQuery && matchesDept && matchesMun;
    });

    const dir = sortDir === "asc" ? 1 : -1;

    const sorted = [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "id":
          return (a.id - b.id) * dir;

        case "placa":
          return (
            a.placa_mina.toLowerCase().localeCompare(b.placa_mina.toLowerCase()) *
            dir
          );

        case "departamento":
          return (
            (a.departamento ?? "")
              .toLowerCase()
              .localeCompare((b.departamento ?? "").toLowerCase()) * dir
          );

        case "municipio":
          return (
            (a.municipio ?? "")
              .toLowerCase()
              .localeCompare((b.municipio ?? "").toLowerCase()) * dir
          );

        default:
          return 0;
      }
    });

    return sorted;
  }, [query.data, q, departamentoFilter, municipioFilter, sortKey, sortDir]);

  const SortIndicator = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <span className="ml-1 text-neutral-300">↕</span>;
    return (
      <span className="ml-1 text-neutral-500">
        {sortDir === "asc" ? "↑" : "↓"}
      </span>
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
          <h1 className="text-2xl font-semibold text-neutral-900">
            Mis títulos mineros
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Títulos asociados a tu cuenta.
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-neutral-600">
              Buscar
            </label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ID, placa, departamento..."
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Departamento
            </label>
            <select
              value={departamentoFilter}
              onChange={(e) => setDepartamentoFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
            >
              <option value="all">Todos</option>
              {departamentoOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Municipio
            </label>
            <select
              value={municipioFilter}
              onChange={(e) => setMunicipioFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
            >
              <option value="all">Todos</option>
              {municipioOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
            />
            Incluir inactivos
          </label>

          <button
            type="button"
            className="ml-auto rounded-lg px-3 py-2 text-sm border"
            onClick={() => query.refetch()}
          >
            Actualizar
          </button>
        </div>
      </div>

      <div className="mt-6">
        {query.isLoading && (
          <p className="text-sm text-neutral-600">Cargando títulos...</p>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Error cargando títulos
            </p>
          </div>
        )}

        {query.data && !error && (
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
            <div className="px-4 py-3 border-b bg-neutral-50 text-sm">
              Total: <b>{filteredAndSorted.length}</b>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-xs uppercase text-neutral-500 bg-white">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <ThButton k="id">ID</ThButton>
                    </th>
                    <th className="px-4 py-3 text-left">
                      <ThButton k="placa">Placa</ThButton>
                    </th>
                    <th className="px-4 py-3 text-left">
                      <ThButton k="departamento">Departamento</ThButton>
                    </th>
                    <th className="px-4 py-3 text-left">
                      <ThButton k="municipio">Municipio</ThButton>
                    </th>
                    <th className="px-4 py-3 text-right">Acción</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {filteredAndSorted.map((t) => (
                    <tr key={t.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3">{t.id}</td>
                      <td className="px-4 py-3 font-medium">
                        {t.placa_mina}
                      </td>
                      <td className="px-4 py-3">{t.departamento ?? "—"}</td>
                      <td className="px-4 py-3">{t.municipio ?? "—"}</td>

                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/dashboard/titulos-mineros/${t.id}`}
                          className="rounded-lg px-3 py-2 text-sm border"
                        >
                          Ver
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {filteredAndSorted.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center">
                        No hay títulos.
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
