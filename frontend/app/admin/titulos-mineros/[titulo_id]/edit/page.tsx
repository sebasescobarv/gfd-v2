"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type TituloMineroOut = {
  id: number;
  id_admin_creador: number;
  id_titular: number;

  operador: string | null;
  tipo_operador: string | null;
  tipo_documento_operador: string | null;
  numero_documento_operador: string | null;

  placa_mina: string;
  etapa_actual: string | null;

  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;

  reservas_minerales: number | null;

  tipo_mina: string | null;
  tipo_explotacion: string | null;
  vida_util: number | null;

  fecha_expiracion: string | null;

  licencia_ambiental: boolean;
  autoridad_ambiental: string | null;
  resolucion_licencia_ambiental: string | null;
  ruta_pdf_licencia_ambiental: string | null;

  inversion_global: number | null;
  inversion_ejecutada: number | null;
  empleados: number | null;

  tipo_yacimiento: string | null;

  pto: boolean;
  resolucion_aprobado_anm: string | null;
  ruta_pdf_pto: string | null;

  estado_titulo: string | null;
  observaciones: string | null;

  is_active: boolean;

  created_at: string;
  updated_at: string | null;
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
    <div>
      <div className="text-xs font-medium text-neutral-600">{label}</div>
      <div className="mt-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-900">
        {value}
      </div>
    </div>
  );
}

export default function AdminTituloMineroEditPage() {
  const router = useRouter();
  const params = useParams<{ titulo_id: string }>();
  const tituloId = Number(params?.titulo_id);

  React.useEffect(() => {
    if (!Number.isFinite(tituloId) || tituloId <= 0) {
      router.replace("/admin/titulos-mineros");
    }
  }, [router, tituloId]);

  const token = getToken() ?? undefined;

  const query = useQuery({
    queryKey: ["titulos-mineros", "detail", tituloId],
    enabled: !!token && Number.isFinite(tituloId) && tituloId > 0,
    queryFn: async () =>
      apiFetch<TituloMineroOut>(`/titulos-mineros/${tituloId}`, { token }),
  });

  const error = isApiError(query.error) ? query.error : null;
  const t = query.data;

  return (
    <div className="p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Editar — Título minero #{Number.isFinite(tituloId) ? tituloId : "—"}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Esta pantalla está lista para edición, pero el backend aún no expone un endpoint
            de actualización para títulos mineros.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/admin/titulos-mineros/${tituloId}`}
            className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
          >
            Volver al detalle
          </Link>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm text-amber-900">
          <span className="font-semibold">Acción requerida:</span> en el OpenAPI actual solo existen{" "}
          <code className="rounded bg-amber-100 px-1">GET /titulos-mineros</code>,{" "}
          <code className="rounded bg-amber-100 px-1">POST /titulos-mineros</code> y{" "}
          <code className="rounded bg-amber-100 px-1">GET /titulos-mineros/&#123;titulo_id&#125;</code>.{" "}
          Para habilitar edición necesitamos que el backend publique{" "}
          <code className="rounded bg-amber-100 px-1">PUT</code> o{" "}
          <code className="rounded bg-amber-100 px-1">PATCH /titulos-mineros/&#123;titulo_id&#125;</code>.
        </p>
      </div>

      {query.isLoading ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <p className="text-sm text-neutral-600">Cargando datos…</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-white p-6">
          <p className="text-sm font-medium text-red-800">
            No se pudo cargar el título.
          </p>
          {error.kind === "Network" ? (
            <p className="mt-2 text-sm text-red-700">{error.message}</p>
          ) : (
            <p className="mt-2 text-sm text-red-700">Error HTTP {error.status}</p>
          )}
        </div>
      ) : !t ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <p className="text-sm text-neutral-600">No hay datos para mostrar.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Placa mina" value={t.placa_mina} />
            <Field label="Titular (ID)" value={t.id_titular} />
            <Field label="Departamento" value={t.departamento ?? "—"} />
            <Field label="Municipio" value={t.municipio ?? "—"} />
            <Field
              label="Coordenadas"
              value={
                t.lat === null && t.lng === null ? "—" : `${t.lat ?? "—"}, ${t.lng ?? "—"}`
              }
            />
            <Field label="Estado título" value={t.estado_titulo ?? "—"} />
            <Field label="Etapa actual" value={t.etapa_actual ?? "—"} />
            <Field label="Observaciones" value={t.observaciones ?? "—"} />
          </div>

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled
              className="rounded-lg px-4 py-2 text-sm font-medium bg-emerald-600 text-white opacity-50"
              title="No hay endpoint de actualización en OpenAPI"
            >
              Guardar cambios
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
