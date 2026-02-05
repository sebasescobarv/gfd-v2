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

export default function AdminTitulosMinerosPage() {
  const [includeInactive, setIncludeInactive] = React.useState(false);

  const [q, setQ] = React.useState("");
  const [departamentoFilter, setDepartamentoFilter] =
    React.useState<string>("all");
  const [municipioFilter, setMunicipioFilter] =
    React.useState<string>("all");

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
    queryKey: ["titulos-mineros", { includeInactive }],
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
      if (t.departamento && t.departamento.trim()) {
        set.add(t.departamento.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const municipioOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const t of query.data ?? []) {
      if (t.municipio && t.municipio.trim()) {
        set.add(t.municipio.trim());
      }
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
          : `${t.placa_mina} ${t.departamento ?? ""} ${t.municipio ?? ""}`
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

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "id":
          return (a.id - b.id) * dir;
        case "placa":
          return (
            a.placa_mina.localeCompare(b.placa_mina) * dir
          );
        case "departamento":
          return (
            (a.departamento ?? "").localeCompare(b.departamento ?? "") * dir
          );
        case "municipio":
          return (
            (a.municipio ?? "").localeCompare(b.municipio ?? "") * dir
          );
        default:
          return 0;
      }
    });
  }, [
    query.data,
    q,
    departamentoFilter,
    municipioFilter,
    sortKey,
    sortDir,
  ]);

  const SortIndicator = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) {
      return <span className="ml-1 text-neutral-300">↕</span>;
    }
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
    <div className="p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#2b313d]">
            Títulos mineros
          </h1>
          <p className="mt-1 text-sm text-[#5b6472]">
            Listado de títulos registrados en el sistema.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] shadow-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-green-600"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
            />
            Incluir inactivos
          </label>

          <Link
            href="/admin/titulos-mineros/new"
            className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Crear título
          </Link>
        </div>
      </div>

      {query.isLoading ? (
        <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
          <p className="text-sm text-[#5b6472]">Cargando títulos…</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-red-700">
            No se pudo cargar el listado.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-black/[0.02] text-xs uppercase text-[#5b6472]">
                <tr>
                  <th className="px-4 py-3">
                    <ThButton k="id">ID</ThButton>
                  </th>
                  <th className="px-4 py-3">
                    <ThButton k="placa">Placa mina</ThButton>
                  </th>
                  <th className="px-4 py-3">
                    <ThButton k="departamento">Departamento</ThButton>
                  </th>
                  <th className="px-4 py-3">
                    <ThButton k="municipio">Municipio</ThButton>
                  </th>
                  <th className="px-4 py-3">Lat</th>
                  <th className="px-4 py-3">Lng</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-black/5">
                {filteredAndSorted.map((t) => (
                  <tr key={t.id} className="hover:bg-black/[0.015]">
                    <td className="px-4 py-3 text-[#2b313d]">{t.id}</td>

                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/admin/titulos-mineros/${t.id}`}
                        className="text-emerald-700 hover:underline"
                      >
                        {t.placa_mina}
                      </Link>
                    </td>

                    <td className="px-4 py-3 text-[#2b313d]">
                      {t.departamento ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[#2b313d]">
                      {t.municipio ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[#2b313d]">
                      {t.lat ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[#2b313d]">
                      {t.lng ?? "—"}
                    </td>
                  </tr>
                ))}

                {filteredAndSorted.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-[#5b6472]"
                    >
                      No hay títulos para mostrar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
