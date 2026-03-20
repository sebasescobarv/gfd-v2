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
};

type SortKey = "id" | "placa" | "nombre" | "departamento" | "municipio";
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
          : `${t.id} ${t.placa_mina} ${t.nombre_proyecto ?? ""} ${
              t.departamento ?? ""
            } ${t.municipio ?? ""}`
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

        case "nombre":
          return (
            (a.nombre_proyecto ?? "")
              .toLowerCase()
              .localeCompare((b.nombre_proyecto ?? "").toLowerCase()) * dir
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

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white overflow-hidden">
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
                  <ThButton k="nombre">Nombre mina</ThButton>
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

                  <td className="px-4 py-3">{t.placa_mina}</td>

                  <td className="px-4 py-3 font-medium">
                    {t.nombre_proyecto ?? "—"}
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
                  <td colSpan={6} className="px-4 py-6 text-center">
                    No hay títulos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}