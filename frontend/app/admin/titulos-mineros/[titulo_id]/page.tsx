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

type TituloMineroOut = {
  id: number;
  id_admin_creador: number;
  id_titular: number;
  placa_mina: string;
  nombre_proyecto: string | null;
  operador: string | null;
  tipo_operador: string | null;
  tipo_documento_operador: string | null;
  numero_documento_operador: string | null;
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
  nombre_admin_creador: string | null;
  nombre_titular: string | null;
};

type MineralOut = {
  id: number;
  nombre: string;
  unidad_referencia: string | null;
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3">
      <div className="text-xs font-medium text-neutral-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-neutral-900">{value ?? "—"}</div>
    </div>
  );
}

function BoolField({ label, value }: { label: string; value: boolean }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3">
      <div className="text-xs font-medium text-neutral-500">{label}</div>
      <div className="mt-1">
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${value ? "bg-emerald-100 text-emerald-800" : "bg-neutral-100 text-neutral-600"}`}>
          {value ? "Sí" : "No"}
        </span>
      </div>
    </div>
  );
}

export default function AdminTituloMineroDetallePage() {
  const params = useParams<{ titulo_id: string }>();
  const rawId = params?.titulo_id;
  const tituloId = typeof rawId === "string" ? Number(rawId) : NaN;
  const token = getToken() ?? undefined;

  const query = useQuery({
    enabled: Number.isFinite(tituloId),
    queryKey: ["titulo-minero", { id: tituloId }],
    queryFn: async () => apiFetch<TituloMineroOut>(`/titulos-mineros/${tituloId}`, { token }),
  });

  const mineralesQuery = useQuery({
    enabled: Number.isFinite(tituloId),
    queryKey: ["titulo-minero-minerales", { id: tituloId }],
    queryFn: async () => apiFetch<MineralOut[]>(`/titulos-mineros/${tituloId}/minerales`, { token }),
  });

  const error = isApiError(query.error) ? query.error : null;
  const t = query.data;
  const minerales = mineralesQuery.data ?? [];

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Detalle título minero</h1>
          <p className="mt-2 text-sm text-neutral-600">Información del título seleccionado.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/admin/titulos-mineros" className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50">
            Volver
          </Link>
          {Number.isFinite(tituloId) && (
            <Link href={`/admin/titulos-mineros/${tituloId}/edit`} className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700">
              Editar
            </Link>
          )}
        </div>
      </div>

      {query.isLoading && <p className="text-sm text-neutral-600">Cargando…</p>}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">Error cargando detalle</p>
          <p className="mt-1 text-sm text-red-700">
            {error.kind === "Network" ? error.message : `Error HTTP ${error.status}`}
          </p>
        </div>
      )}

      {t && (
        <>
          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Identificación</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="ID" value={t.id} />
              <Field label="Placa mina" value={t.placa_mina} />
              <Field label="Nombre del proyecto" value={t.nombre_proyecto} />
              <Field label="Estado del título" value={t.estado_titulo} />
              <Field label="Etapa actual" value={t.etapa_actual} />
              <BoolField label="Activo" value={t.is_active} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Ubicación</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Departamento" value={t.departamento} />
              <Field label="Municipio" value={t.municipio} />
              <Field label="Latitud" value={t.lat} />
              <Field label="Longitud" value={t.lng} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Minerales explotados</h2>
            {minerales.length === 0 ? (
              <p className="text-sm text-neutral-500">Sin minerales asignados.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {minerales.map((m) => (
                  <span key={m.id} className="rounded-full bg-emerald-100 text-emerald-800 text-sm px-3 py-1 font-medium">
                    {m.nombre}{m.unidad_referencia ? ` (${m.unidad_referencia})` : ""}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Operador</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Operador" value={t.operador} />
              <Field label="Tipo operador" value={t.tipo_operador} />
              <Field label="Tipo documento" value={t.tipo_documento_operador} />
              <Field label="Número documento" value={t.numero_documento_operador} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Características técnicas</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Tipo de mina" value={t.tipo_mina} />
              <Field label="Tipo de explotación" value={t.tipo_explotacion} />
              <Field label="Tipo de yacimiento" value={t.tipo_yacimiento} />
              <Field label="Reservas minerales" value={t.reservas_minerales} />
              <Field label="Vida útil (años)" value={t.vida_util} />
              <Field label="Fecha expiración" value={t.fecha_expiracion} />
              <Field label="Empleados" value={t.empleados} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Inversión</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Inversión global" value={t.inversion_global} />
              <Field label="Inversión ejecutada" value={t.inversion_ejecutada} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Licencia ambiental</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <BoolField label="Tiene licencia" value={t.licencia_ambiental} />
              <Field label="Autoridad ambiental" value={t.autoridad_ambiental} />
              <Field label="Resolución" value={t.resolucion_licencia_ambiental} />
              <Field label="Ruta PDF licencia" value={t.ruta_pdf_licencia_ambiental} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">PTO</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <BoolField label="Tiene PTO" value={t.pto} />
              <Field label="Resolución aprobado ANM" value={t.resolucion_aprobado_anm} />
              <Field label="Ruta PDF PTO" value={t.ruta_pdf_pto} />
            </div>
          </section>

          {t.observaciones && (
            <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-2">
              <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Observaciones</h2>
              <p className="text-sm text-neutral-700">{t.observaciones}</p>
            </section>
          )}

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Auditoría</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Creado" value={t.created_at ? new Date(t.created_at).toLocaleString("es-CO") : "—"} />
              <Field label="Actualizado" value={t.updated_at ? new Date(t.updated_at).toLocaleString("es-CO") : "—"} />
              <Field label="Admin creador" value={t.nombre_admin_creador ?? `Admin #${t.id_admin_creador}`} />
              <Field label="Titular" value={t.nombre_titular ?? `Titular #${t.id_titular}`} />
            </div>
          </section>
        </>
      )}
    </main>
  );
}
