"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type OperarioOut = {
  id_usuario: number;
  id_titular: number;
  id_titulo_principal: number;
  telefono: string | null;
  tipo_direccion: string | null;
  direccion: string | null;
};

type FrenteOut = {
  id: number;
  id_titulo_minero: number;
  nombre: string;
  lat: number | null;
  lng: number | null;
};

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

function Field({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-3">
      <div className="text-xs font-medium text-neutral-600">{label}</div>
      <div className="mt-1 text-sm text-neutral-900">{value ?? "—"}</div>
    </div>
  );
}

export default function OperarioDetailPage() {
  const params = useParams<{ idUsuario: string }>();
  const idRaw = params?.idUsuario ?? "";
  const idUsuario = Number(idRaw);

  const token = getToken() ?? undefined;

  const query = useQuery({
    queryKey: ["operario-detail", { idUsuario }],
    enabled: Number.isFinite(idUsuario) && idUsuario > 0,
    queryFn: async () =>
      apiFetch<OperarioOut>(`/operarios/${idUsuario}`, { token }),
  });

  const frentesQuery = useQuery({
    queryKey: ["frentes-mine-by-operario", query.data?.id_titulo_principal],
    enabled: !!query.data?.id_titulo_principal,
    queryFn: async () =>
      apiFetch<FrenteOut[]>(
        `/frentes-produccion/mine?id_titulo_minero=${query.data!.id_titulo_principal}`,
        { token }
      ),
  });

  const error = isApiError(query.error) ? query.error : null;
  const frentesError = isApiError(frentesQuery.error) ? frentesQuery.error : null;

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Detalle del operario
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Información básica del operario.
          </p>
        </div>

        <Link
          href="/dashboard/operarios"
          className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
        >
          Volver
        </Link>
      </div>

      <div className="mt-6">
        {query.isLoading && (
          <p className="text-sm text-neutral-600">Cargando operario...</p>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Error cargando operario
            </p>
            <p className="mt-1 text-sm text-red-700">
              {error.kind === "Network"
                ? error.message
                : error.kind === "Validation"
                ? "Error de validación."
                : `Error HTTP ${error.status}`}
            </p>
          </div>
        )}

        {query.data && !error && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="ID usuario" value={query.data.id_usuario} />
              <Field label="ID titular" value={query.data.id_titular} />
              <Field
                label="Título principal"
                value={query.data.id_titulo_principal}
              />
              <Field label="Teléfono" value={query.data.telefono ?? "—"} />
              <Field
                label="Tipo dirección"
                value={query.data.tipo_direccion ?? "—"}
              />
              <Field label="Dirección" value={query.data.direccion ?? "—"} />
            </div>

            <div className="mt-6 rounded-xl border border-neutral-200 bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50">
                <h2 className="text-sm font-semibold text-neutral-900">
                  Frentes disponibles del título principal
                </h2>
              </div>

              {frentesQuery.isLoading && (
                <div className="px-4 py-4">
                  <p className="text-sm text-neutral-600">Cargando frentes...</p>
                </div>
              )}

              {frentesError && (
                <div className="p-4">
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                    <p className="text-sm font-medium text-red-800">
                      Error cargando frentes
                    </p>
                    <p className="mt-1 text-sm text-red-700">
                      {frentesError.kind === "Network"
                        ? frentesError.message
                        : frentesError.kind === "Validation"
                        ? "Error de validación."
                        : `Error HTTP ${frentesError.status}`}
                    </p>
                  </div>
                </div>
              )}

              {frentesQuery.data && !frentesError && (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="text-xs uppercase tracking-wide text-neutral-500 bg-white">
                      <tr>
                        <th className="text-left font-semibold px-4 py-3">ID</th>
                        <th className="text-left font-semibold px-4 py-3">
                          Nombre
                        </th>
                        <th className="text-left font-semibold px-4 py-3">Lat</th>
                        <th className="text-left font-semibold px-4 py-3">Lng</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-neutral-200">
                      {frentesQuery.data.map((frente) => (
                        <tr key={frente.id} className="hover:bg-neutral-50">
                          <td className="px-4 py-3 text-neutral-700">
                            {frente.id}
                          </td>
                          <td className="px-4 py-3 text-neutral-700">
                            {frente.nombre}
                          </td>
                          <td className="px-4 py-3 text-neutral-700">
                            {frente.lat ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-neutral-700">
                            {frente.lng ?? "—"}
                          </td>
                        </tr>
                      ))}

                      {frentesQuery.data.length === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-6 text-center text-neutral-600"
                          >
                            No hay frentes disponibles para este título.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}