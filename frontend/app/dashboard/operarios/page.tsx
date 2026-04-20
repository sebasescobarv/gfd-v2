"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type OperarioListOut = {
  id_usuario: number;
  id_titular: number;
  nombre: string | null;
  id_titulo_minero: number | null;
  placa_titulo_minero: string | null;
  nombre_proyecto_minero: string | null;
  telefono: string | null;
  tipo_direccion: string | null;
  direccion: string | null;
};

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

export default function TitularOperariosPage() {
  const token = getToken() ?? undefined;

  const query = useQuery({
    queryKey: ["operarios-mine"],
    queryFn: async () => apiFetch<OperarioListOut[]>(`/operarios/mine`, { token }),
  });

  const error = isApiError(query.error) ? query.error : null;

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Operarios</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Operarios creados por tu cuenta (titular).
          </p>
        </div>

        <Link
          href="/dashboard/operarios/new"
          className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
        >
          Crear operario
        </Link>
      </div>

      <div className="mt-6">
        {query.isLoading && (
          <p className="text-sm text-neutral-600">Cargando operarios...</p>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Error cargando operarios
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
                  {query.data.length}
                </span>
              </div>

              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
                onClick={() => query.refetch()}
              >
                Actualizar
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-xs uppercase tracking-wide text-neutral-500 bg-white">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">
                      Nombre
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      Título principal
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      Teléfono
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      Dirección
                    </th>
                    <th className="text-right font-semibold px-4 py-3">Acción</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-200">
                  {query.data.map((o) => (
                    <tr key={o.id_usuario} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 text-neutral-700">
                        {o.nombre ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-neutral-700">
                        {o.placa_titulo_minero && o.nombre_proyecto_minero
                          ? `${o.placa_titulo_minero} — ${o.nombre_proyecto_minero}`
                          : o.placa_titulo_minero ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-neutral-700">
                        {o.telefono ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-neutral-700">
                        {[o.tipo_direccion, o.direccion].filter(Boolean).join(" ") ||
                          "—"}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/dashboard/operarios/${o.id_usuario}`}
                          className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
                        >
                          Ver
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {query.data.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-6 text-center text-neutral-600"
                      >
                        No hay operarios todavía.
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
