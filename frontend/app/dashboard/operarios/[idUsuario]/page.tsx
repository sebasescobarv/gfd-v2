"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type OperarioOut = {
  id_usuario: number;
  nombre: string | null;
  email: string | null;
  id_titulo_minero: number | null;
  placa_titulo_minero: string | null;
  nombre_proyecto_minero: string | null;
  is_active: boolean | null;
  created_at: string | null;
  telefono: string | null;
  tipo_direccion: string | null;
  direccion: string | null;
};

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-3">
      <div className="text-xs font-medium text-neutral-600">{label}</div>
      <div className="mt-1 text-sm text-neutral-900">{value ?? "—"}</div>
    </div>
  );
}

export default function OperarioDetailPage() {
  const params = useParams<{ idUsuario: string }>();
  const idUsuario = Number(params?.idUsuario ?? "");
  const token = getToken() ?? undefined;

  const query = useQuery({
    queryKey: ["operario-detail", { idUsuario }],
    enabled: Number.isFinite(idUsuario) && idUsuario > 0,
    queryFn: async () =>
      apiFetch<OperarioOut>(`/operarios/mine/${idUsuario}`, { token }),
  });

  const error = isApiError(query.error) ? query.error : null;
  const d = query.data;

  const tituloLabel = d?.placa_titulo_minero
    ? d.nombre_proyecto_minero
      ? `${d.placa_titulo_minero} — ${d.nombre_proyecto_minero}`
      : d.placa_titulo_minero
    : null;

  const createdAtLabel = d?.created_at
    ? new Date(d.created_at).toLocaleDateString("es-CO", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <main className="p-6 max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Detalle del operario
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Información de perfil — solo lectura.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/operarios/${idUsuario}/edit`}
            className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Editar
          </Link>
          <Link
            href="/dashboard/operarios"
            className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
          >
            Volver
          </Link>
        </div>
      </div>

      <div className="mt-6">
        {query.isLoading && (
          <p className="text-sm text-neutral-600">Cargando operario…</p>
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

        {d && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Nombre completo" value={d.nombre} />
            <Field label="Email" value={d.email} />
            <Field label="Título minero" value={tituloLabel} />
            <Field
              label="Estado"
              value={
                d.is_active === null ? null : (
                  <span
                    className={
                      d.is_active
                        ? "font-medium text-emerald-700"
                        : "font-medium text-red-600"
                    }
                  >
                    {d.is_active ? "Activo" : "Inactivo"}
                  </span>
                )
              }
            />
            <Field label="Fecha de creación" value={createdAtLabel} />
            <Field label="Teléfono" value={d.telefono} />
            <Field label="Tipo dirección" value={d.tipo_direccion} />
            <Field label="Dirección" value={d.direccion} />
          </div>
        )}
      </div>
    </main>
  );
}
