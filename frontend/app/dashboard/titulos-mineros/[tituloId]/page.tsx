"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type TituloMineroOut = {
  id: number;
  id_admin_creador: number | null;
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
    <div className="rounded-lg border border-neutral-200 bg-white p-3">
      <div className="text-xs font-medium text-neutral-600">{label}</div>
      <div className="mt-1 text-sm text-neutral-900 break-words">
        {value ?? "—"}
      </div>
    </div>
  );
}

export default function DashboardTituloMineroDetailPage() {
  const params = useParams<{ tituloId: string }>();
  const tituloIdRaw = params?.tituloId ?? "";
  const tituloId = Number(tituloIdRaw);

  const token = getToken() ?? undefined;

  const query = useQuery({
    queryKey: ["titulo-minero", { tituloId }],
    enabled: Number.isFinite(tituloId) && tituloId > 0,
    queryFn: async () => {
      return apiFetch<TituloMineroOut>(`/titulos-mineros/${tituloId}`, { token });
    },
  });

  const error = isApiError(query.error) ? query.error : null;

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Detalle del título
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Información registrada del título minero.
          </p>
        </div>

        <Link
          href="/dashboard/titulos-mineros"
          className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
        >
          Volver
        </Link>
      </div>

      {!Number.isFinite(tituloId) || tituloId <= 0 ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">ID inválido</p>
          <p className="mt-1 text-sm text-red-700">
            El ID de título en la URL no es válido.
          </p>
        </div>
      ) : (
        <div className="mt-6">
          {query.isLoading && (
            <p className="text-sm text-neutral-600">Cargando detalle...</p>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-800">
                Error cargando título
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
            <>
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                <div className="text-sm text-neutral-700">
                  <span className="font-semibold text-neutral-900">
                    {query.data.placa_mina}
                  </span>{" "}
                  · ID {query.data.id} ·{" "}
                  {query.data.is_active ? "Activo" : "Inactivo"}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                <Field label="Operador" value={query.data.operador ?? "—"} />
                <Field
                  label="Tipo operador"
                  value={query.data.tipo_operador ?? "—"}
                />
                <Field
                  label="Tipo doc operador"
                  value={query.data.tipo_documento_operador ?? "—"}
                />
                <Field
                  label="Número doc operador"
                  value={query.data.numero_documento_operador ?? "—"}
                />

                <Field label="Departamento" value={query.data.departamento ?? "—"} />
                <Field label="Municipio" value={query.data.municipio ?? "—"} />
                <Field label="Lat" value={query.data.lat ?? "—"} />
                <Field label="Lng" value={query.data.lng ?? "—"} />

                <Field label="Etapa actual" value={query.data.etapa_actual ?? "—"} />
                <Field label="Reservas" value={query.data.reservas_minerales ?? "—"} />
                <Field label="Tipo mina" value={query.data.tipo_mina ?? "—"} />
                <Field
                  label="Tipo explotación"
                  value={query.data.tipo_explotacion ?? "—"}
                />
                <Field label="Vida útil" value={query.data.vida_util ?? "—"} />
                <Field
                  label="Fecha expiración"
                  value={query.data.fecha_expiracion ?? "—"}
                />

                <Field
                  label="Licencia ambiental"
                  value={query.data.licencia_ambiental ? "Sí" : "No"}
                />
                <Field
                  label="Autoridad ambiental"
                  value={query.data.autoridad_ambiental ?? "—"}
                />
                <Field
                  label="Resolución licencia"
                  value={query.data.resolucion_licencia_ambiental ?? "—"}
                />
                <Field
                  label="PDF licencia (ruta)"
                  value={query.data.ruta_pdf_licencia_ambiental ?? "—"}
                />

                <Field label="Inversión global" value={query.data.inversion_global ?? "—"} />
                <Field
                  label="Inversión ejecutada"
                  value={query.data.inversion_ejecutada ?? "—"}
                />
                <Field label="Empleados" value={query.data.empleados ?? "—"} />

                <Field
                  label="Tipo yacimiento"
                  value={query.data.tipo_yacimiento ?? "—"}
                />
                <Field label="PTO" value={query.data.pto ? "Sí" : "No"} />
                <Field
                  label="Resolución ANM"
                  value={query.data.resolucion_aprobado_anm ?? "—"}
                />
                <Field
                  label="PDF PTO (ruta)"
                  value={query.data.ruta_pdf_pto ?? "—"}
                />

                <Field label="Estado" value={query.data.estado_titulo ?? "—"} />
                <Field
                  label="Observaciones"
                  value={query.data.observaciones ?? "—"}
                />

                <Field label="Creado" value={query.data.created_at} />
                <Field label="Actualizado" value={query.data.updated_at ?? "—"} />
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}
