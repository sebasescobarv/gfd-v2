"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

type MineralDetailOut = {
  id: number;
  nombre: string;
  precio_referencia: number | null;
  unidad_referencia: string | null;
  uso_descripcion: string | null;
  is_active: boolean;
};

export default function AdminMineralDetallePage() {
  const params = useParams<{ mineral_id: string }>();
  const rawId = params?.mineral_id;
  const mineralId = typeof rawId === "string" ? Number(rawId) : NaN;

  const token = getToken() ?? undefined;

  const query = useQuery({
    enabled: Number.isFinite(mineralId),
    queryKey: ["mineral", { id: mineralId }],
    queryFn: async () => {
      return apiFetch<MineralDetailOut>(`/minerales/${mineralId}`, { token });
    },
  });

  const error = isApiError(query.error) ? query.error : null;

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Detalle mineral
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Información del mineral seleccionado.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/minerales"
            className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
          >
            Volver al listado
          </Link>

          {Number.isFinite(mineralId) && (
            <Link
              href={`/admin/minerales/${mineralId}/edit`}
              className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Editar
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6">
        {!Number.isFinite(mineralId) && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">ID inválido</p>
            <p className="mt-1 text-sm text-red-700">
              La ruta no contiene un identificador numérico válido.
            </p>
          </div>
        )}

        {Number.isFinite(mineralId) && query.isLoading && (
          <p className="text-sm text-neutral-600">Cargando detalle...</p>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Error cargando detalle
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
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="ID" value={query.data.id} />
              <Field label="Nombre" value={query.data.nombre} />
              <Field
                label="Precio referencia"
                value={query.data.precio_referencia ?? "—"}
              />
              <Field
                label="Unidad referencia"
                value={query.data.unidad_referencia ?? "—"}
              />
              <Field
                label="Uso / descripción"
                value={query.data.uso_descripcion ?? "—"}
              />
              <Field
                label="Estado"
                value={
                  query.data.is_active ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-xs font-medium">
                      Activo
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200 px-2 py-0.5 text-xs font-medium">
                      Inactivo
                    </span>
                  )
                }
              />
            </div>
          </div>
        )}

        {Number.isFinite(mineralId) && !query.isLoading && !error && !query.data && (
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-sm text-neutral-600">No hay datos para mostrar.</p>
          </div>
        )}
      </div>
    </main>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3">
      <div className="text-xs font-medium text-neutral-600">{label}</div>
      <div className="mt-1 text-sm font-medium text-neutral-900">{value}</div>
    </div>
  );
}
