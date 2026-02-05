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

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-2 md:grid-cols-[220px_1fr] md:gap-3">
      <div className="text-xs font-medium text-[#5b6472]">{label}</div>
      <div className="text-sm text-[#2b313d]">{value}</div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-black/10 bg-white px-2 py-0.5 text-xs font-medium text-[#2b313d]">
      {children}
    </span>
  );
}

export default function AdminTituloMineroDetailPage() {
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
          <h1 className="text-xl font-semibold tracking-tight text-[#2b313d]">
            Detalle — Título minero #{Number.isFinite(tituloId) ? tituloId : "—"}
          </h1>
          <p className="mt-1 text-sm text-[#5b6472]">
            Información completa del título minero.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/admin/titulos-mineros/${tituloId}/edit`}
            className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Editar
          </Link>

          <Link
            href="/admin/titulos-mineros"
            className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] hover:bg-black/[0.02]"
          >
            Volver
          </Link>
        </div>
      </div>

      {query.isLoading ? (
        <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
          <p className="text-sm text-[#5b6472]">Cargando detalle…</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-red-700">
            No se pudo cargar el detalle.
          </p>
          {error.kind === "Network" ? (
            <p className="mt-2 text-sm text-red-700">{error.message}</p>
          ) : (
            <p className="mt-2 text-sm text-red-700">Error HTTP {error.status}</p>
          )}
        </div>
      ) : !t ? (
        <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
          <p className="text-sm text-[#5b6472]">No hay datos para mostrar.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-sm font-semibold text-[#2b313d]">
                  {t.placa_mina}
                </div>
                <div className="mt-1 text-sm text-[#5b6472]">
                  {t.departamento ?? "—"} • {t.municipio ?? "—"}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge>Titular ID: {t.id_titular}</Badge>
                <Badge>{t.is_active ? "Activo" : "Inactivo"}</Badge>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#2b313d]">Generales</h2>
            <div className="mt-3 divide-y divide-black/5">
              <InfoRow label="ID" value={t.id} />
              <InfoRow label="Placa mina" value={t.placa_mina} />
              <InfoRow label="Etapa actual" value={t.etapa_actual ?? "—"} />
              <InfoRow label="Departamento" value={t.departamento ?? "—"} />
              <InfoRow label="Municipio" value={t.municipio ?? "—"} />
              <InfoRow
                label="Coordenadas"
                value={
                  t.lat === null && t.lng === null
                    ? "—"
                    : `${t.lat ?? "—"}, ${t.lng ?? "—"}`
                }
              />
              <InfoRow label="Estado título" value={t.estado_titulo ?? "—"} />
              <InfoRow label="Observaciones" value={t.observaciones ?? "—"} />
            </div>
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#2b313d]">Operador</h2>
            <div className="mt-3 divide-y divide-black/5">
              <InfoRow label="Operador" value={t.operador ?? "—"} />
              <InfoRow label="Tipo operador" value={t.tipo_operador ?? "—"} />
              <InfoRow
                label="Tipo documento operador"
                value={t.tipo_documento_operador ?? "—"}
              />
              <InfoRow
                label="Número documento operador"
                value={t.numero_documento_operador ?? "—"}
              />
            </div>
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#2b313d]">Parámetros</h2>
            <div className="mt-3 divide-y divide-black/5">
              <InfoRow label="Reservas minerales" value={t.reservas_minerales ?? "—"} />
              <InfoRow label="Tipo mina" value={t.tipo_mina ?? "—"} />
              <InfoRow label="Tipo explotación" value={t.tipo_explotacion ?? "—"} />
              <InfoRow label="Vida útil" value={t.vida_util ?? "—"} />
              <InfoRow label="Tipo yacimiento" value={t.tipo_yacimiento ?? "—"} />
              <InfoRow label="Fecha expiración" value={t.fecha_expiracion ?? "—"} />
            </div>
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#2b313d]">
              Licencia ambiental
            </h2>
            <div className="mt-3 divide-y divide-black/5">
              <InfoRow
                label="Tiene licencia"
                value={t.licencia_ambiental ? "Sí" : "No"}
              />
              <InfoRow label="Autoridad ambiental" value={t.autoridad_ambiental ?? "—"} />
              <InfoRow
                label="Resolución licencia"
                value={t.resolucion_licencia_ambiental ?? "—"}
              />
              <InfoRow
                label="Ruta PDF licencia"
                value={t.ruta_pdf_licencia_ambiental ?? "—"}
              />
            </div>
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#2b313d]">PTO</h2>
            <div className="mt-3 divide-y divide-black/5">
              <InfoRow label="PTO" value={t.pto ? "Sí" : "No"} />
              <InfoRow
                label="Resolución aprobado ANM"
                value={t.resolucion_aprobado_anm ?? "—"}
              />
              <InfoRow label="Ruta PDF PTO" value={t.ruta_pdf_pto ?? "—"} />
            </div>
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#2b313d]">Inversión</h2>
            <div className="mt-3 divide-y divide-black/5">
              <InfoRow label="Inversión global" value={t.inversion_global ?? "—"} />
              <InfoRow label="Inversión ejecutada" value={t.inversion_ejecutada ?? "—"} />
              <InfoRow label="Empleados" value={t.empleados ?? "—"} />
            </div>
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#2b313d]">Auditoría</h2>
            <div className="mt-3 divide-y divide-black/5">
              <InfoRow label="Admin creador (ID)" value={t.id_admin_creador} />
              <InfoRow label="Creado" value={t.created_at} />
              <InfoRow label="Actualizado" value={t.updated_at ?? "—"} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
