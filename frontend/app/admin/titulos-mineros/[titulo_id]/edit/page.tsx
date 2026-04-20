"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

// ─── Types ───────────────────────────────────────────────────────────────────

type TituloMineroOut = {
  id: number;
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
  vertices_poligono: string | null;
  area_ha: number | null;
  fecha_inscripcion: string | null;
  clasificacion: string | null;
  estado_titulo: string | null;
  observaciones: string | null;
  is_active: boolean;
};

type FormState = {
  placa_mina: string;
  nombre_proyecto: string;
  estado_titulo: string;
  etapa_actual: string;
  is_active: boolean;
  departamento: string;
  municipio: string;
  lat: string;
  lng: string;
  operador: string;
  tipo_operador: string;
  tipo_documento_operador: string;
  numero_documento_operador: string;
  tipo_mina: string;
  tipo_explotacion: string;
  tipo_yacimiento: string;
  reservas_minerales: string;
  vida_util: string;
  fecha_expiracion: string;
  empleados: string;
  inversion_global: string;
  inversion_ejecutada: string;
  licencia_ambiental: boolean;
  autoridad_ambiental: string;
  resolucion_licencia_ambiental: string;
  ruta_pdf_licencia_ambiental: string;
  pto: boolean;
  resolucion_aprobado_anm: string;
  ruta_pdf_pto: string;
  vertices_poligono: string;
  area_ha: string;
  fecha_inscripcion: string;
  clasificacion: string;
  observaciones: string;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

function initForm(t: TituloMineroOut): FormState {
  return {
    placa_mina: t.placa_mina,
    nombre_proyecto: t.nombre_proyecto ?? "",
    estado_titulo: t.estado_titulo ?? "",
    etapa_actual: t.etapa_actual ?? "",
    is_active: t.is_active,
    departamento: t.departamento ?? "",
    municipio: t.municipio ?? "",
    lat: t.lat !== null ? String(t.lat) : "",
    lng: t.lng !== null ? String(t.lng) : "",
    operador: t.operador ?? "",
    tipo_operador: t.tipo_operador ?? "",
    tipo_documento_operador: t.tipo_documento_operador ?? "",
    numero_documento_operador: t.numero_documento_operador ?? "",
    tipo_mina: t.tipo_mina ?? "",
    tipo_explotacion: t.tipo_explotacion ?? "",
    tipo_yacimiento: t.tipo_yacimiento ?? "",
    reservas_minerales: t.reservas_minerales !== null ? String(t.reservas_minerales) : "",
    vida_util: t.vida_util !== null ? String(t.vida_util) : "",
    fecha_expiracion: t.fecha_expiracion ?? "",
    empleados: t.empleados !== null ? String(t.empleados) : "",
    inversion_global: t.inversion_global !== null ? String(t.inversion_global) : "",
    inversion_ejecutada: t.inversion_ejecutada !== null ? String(t.inversion_ejecutada) : "",
    licencia_ambiental: t.licencia_ambiental,
    autoridad_ambiental: t.autoridad_ambiental ?? "",
    resolucion_licencia_ambiental: t.resolucion_licencia_ambiental ?? "",
    ruta_pdf_licencia_ambiental: t.ruta_pdf_licencia_ambiental ?? "",
    pto: t.pto,
    resolucion_aprobado_anm: t.resolucion_aprobado_anm ?? "",
    ruta_pdf_pto: t.ruta_pdf_pto ?? "",
    vertices_poligono: t.vertices_poligono ?? "",
    area_ha: t.area_ha !== null ? String(t.area_ha) : "",
    fecha_inscripcion: t.fecha_inscripcion ?? "",
    clasificacion: t.clasificacion ?? "",
    observaciones: t.observaciones ?? "",
  };
}

function toPayload(form: FormState): Record<string, unknown> {
  const s = (v: string) => v.trim() || null;
  const n = (v: string) => v.trim() !== "" ? Number(v) : null;
  return {
    placa_mina: form.placa_mina.trim(),
    nombre_proyecto: s(form.nombre_proyecto),
    estado_titulo: s(form.estado_titulo),
    etapa_actual: s(form.etapa_actual),
    is_active: form.is_active,
    departamento: s(form.departamento),
    municipio: s(form.municipio),
    lat: n(form.lat),
    lng: n(form.lng),
    operador: s(form.operador),
    tipo_operador: s(form.tipo_operador),
    tipo_documento_operador: s(form.tipo_documento_operador),
    numero_documento_operador: s(form.numero_documento_operador),
    tipo_mina: s(form.tipo_mina),
    tipo_explotacion: s(form.tipo_explotacion),
    tipo_yacimiento: s(form.tipo_yacimiento),
    reservas_minerales: n(form.reservas_minerales),
    vida_util: n(form.vida_util),
    fecha_expiracion: s(form.fecha_expiracion),
    empleados: n(form.empleados),
    inversion_global: n(form.inversion_global),
    inversion_ejecutada: n(form.inversion_ejecutada),
    licencia_ambiental: form.licencia_ambiental,
    autoridad_ambiental: s(form.autoridad_ambiental),
    resolucion_licencia_ambiental: s(form.resolucion_licencia_ambiental),
    ruta_pdf_licencia_ambiental: s(form.ruta_pdf_licencia_ambiental),
    pto: form.pto,
    resolucion_aprobado_anm: s(form.resolucion_aprobado_anm),
    ruta_pdf_pto: s(form.ruta_pdf_pto),
    vertices_poligono: s(form.vertices_poligono),
    area_ha: n(form.area_ha),
    fecha_inscripcion: s(form.fecha_inscripcion),
    clasificacion: s(form.clasificacion),
    observaciones: s(form.observaciones),
  };
}

// ─── Static options ───────────────────────────────────────────────────────────

const ESTADOS_TITULO = [
  "Activo",
  "Vigente",
  "Suspendido",
  "En trámite",
  "Vencido",
  "Caducado",
];

const TIPOS_OPERADOR = ["Persona Natural", "Persona Jurídica"];

const TIPOS_DOCUMENTO = [
  "NIT",
  "Cédula de ciudadanía",
  "Cédula de extranjería",
  "Pasaporte",
];

const CLASIFICACIONES_MINERIA = [
  "Pequeña minería",
  "Mediana minería",
  "Gran minería",
];

// ─── Input primitives ─────────────────────────────────────────────────────────

const inputCls =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 " +
  "focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 " +
  "disabled:bg-neutral-50 disabled:text-neutral-500";

function TextField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-neutral-600">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={inputCls}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = "— Sin especificar —",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-neutral-600">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  step = "any",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-neutral-600">{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        step={step}
        className={inputCls}
      />
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-neutral-600">{label}</label>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </div>
  );
}

function CheckField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
      />
      <label className="text-sm font-medium text-neutral-700">{label}</label>
    </div>
  );
}

function Section({
  title,
  cols = 3,
  children,
}: {
  title: string;
  cols?: 2 | 3;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-700">{title}</h2>
      <div className={`grid grid-cols-1 gap-4 ${cols === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
        {children}
      </div>
    </section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminTituloMineroEditPage() {
  const router = useRouter();
  const params = useParams<{ titulo_id: string }>();
  const tituloId = Number(params?.titulo_id);
  const token = getToken() ?? undefined;

  const [form, setForm] = React.useState<FormState | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const query = useQuery({
    queryKey: ["titulos-mineros", "detail", tituloId],
    enabled: Number.isFinite(tituloId) && tituloId > 0,
    queryFn: async () =>
      apiFetch<TituloMineroOut>(`/titulos-mineros/${tituloId}`, { token }),
    staleTime: 0,
  });

  // Initialise form once data arrives (don't reinitialise on re-renders)
  React.useEffect(() => {
    if (query.data && form === null) {
      setForm(initForm(query.data));
    }
  }, [query.data, form]);

  const pageTitle =
    query.data?.nombre_proyecto || query.data?.placa_mina || `#${tituloId}`;

  // Generic setter
  const set =
    <K extends keyof FormState>(field: K) =>
    (value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [field]: value } : prev));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    if (!form.placa_mina.trim()) {
      setSaveError("La placa de mina es requerida.");
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      await apiFetch<TituloMineroOut>(`/titulos-mineros/${tituloId}`, {
        method: "PUT",
        token,
        body: toPayload(form),
      });
      router.push(`/admin/titulos-mineros/${tituloId}`);
    } catch (err) {
      if (isApiError(err)) {
        if (err.kind === "Validation") {
          setSaveError(Object.values(err.fieldErrors).flat().join("; "));
        } else if (err.kind === "Server") {
          const detail = (err.data as { detail?: string })?.detail;
          setSaveError(
            typeof detail === "string"
              ? detail
              : `Error del servidor (${err.status})`
          );
        } else if (err.kind === "Network") {
          setSaveError(err.message);
        } else {
          setSaveError("Error inesperado.");
        }
      } else {
        setSaveError("Error inesperado.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!Number.isFinite(tituloId) || tituloId <= 0) return null;

  return (
    <main className="p-6 space-y-6">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-xs text-neutral-500">Editando título minero</p>
          <h1 className="text-2xl font-semibold text-neutral-900">
            {query.isLoading ? "Cargando…" : pageTitle}
          </h1>
        </div>
        <Link
          href={`/admin/titulos-mineros/${tituloId}`}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
        >
          Cancelar
        </Link>
      </div>

      {/* ── Loading / error states ── */}
      {query.isLoading && (
        <p className="text-sm text-neutral-500">Cargando datos…</p>
      )}

      {query.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">
            No se pudo cargar el título minero.
          </p>
        </div>
      )}

      {/* ── Form ── */}
      {form && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Identificación */}
          <Section title="Identificación">
            <TextField
              label="Placa mina *"
              value={form.placa_mina}
              onChange={set("placa_mina")}
            />
            <TextField
              label="Nombre del proyecto"
              value={form.nombre_proyecto}
              onChange={set("nombre_proyecto")}
            />
            <SelectField
              label="Estado del título"
              value={form.estado_titulo}
              onChange={set("estado_titulo")}
              options={ESTADOS_TITULO}
            />
            <TextField
              label="Etapa actual"
              value={form.etapa_actual}
              onChange={set("etapa_actual")}
            />
            <div className="flex items-end pb-1">
              <CheckField
                label="Activo"
                value={form.is_active}
                onChange={set("is_active")}
              />
            </div>
          </Section>

          {/* Ubicación */}
          <Section title="Ubicación">
            <TextField
              label="Departamento"
              value={form.departamento}
              onChange={set("departamento")}
            />
            <TextField
              label="Municipio"
              value={form.municipio}
              onChange={set("municipio")}
            />
            <NumberField
              label="Latitud"
              value={form.lat}
              onChange={set("lat")}
            />
            <NumberField
              label="Longitud"
              value={form.lng}
              onChange={set("lng")}
            />
          </Section>

          {/* Operador */}
          <Section title="Operador">
            <TextField
              label="Operador"
              value={form.operador}
              onChange={set("operador")}
            />
            <SelectField
              label="Tipo operador"
              value={form.tipo_operador}
              onChange={set("tipo_operador")}
              options={TIPOS_OPERADOR}
            />
            <SelectField
              label="Tipo documento"
              value={form.tipo_documento_operador}
              onChange={set("tipo_documento_operador")}
              options={TIPOS_DOCUMENTO}
            />
            <TextField
              label="Número documento"
              value={form.numero_documento_operador}
              onChange={set("numero_documento_operador")}
            />
          </Section>

          {/* Características técnicas */}
          <Section title="Características técnicas">
            <TextField
              label="Tipo de mina"
              value={form.tipo_mina}
              onChange={set("tipo_mina")}
            />
            <TextField
              label="Tipo de explotación"
              value={form.tipo_explotacion}
              onChange={set("tipo_explotacion")}
            />
            <TextField
              label="Tipo de yacimiento"
              value={form.tipo_yacimiento}
              onChange={set("tipo_yacimiento")}
            />
            <NumberField
              label="Reservas minerales"
              value={form.reservas_minerales}
              onChange={set("reservas_minerales")}
            />
            <NumberField
              label="Vida útil (años)"
              value={form.vida_util}
              onChange={set("vida_util")}
              step="1"
            />
            <DateField
              label="Fecha expiración"
              value={form.fecha_expiracion}
              onChange={set("fecha_expiracion")}
            />
            <NumberField
              label="Empleados"
              value={form.empleados}
              onChange={set("empleados")}
              step="1"
            />
          </Section>

          {/* Inversión */}
          <Section title="Inversión" cols={2}>
            <NumberField
              label="Inversión global"
              value={form.inversion_global}
              onChange={set("inversion_global")}
            />
            <NumberField
              label="Inversión ejecutada"
              value={form.inversion_ejecutada}
              onChange={set("inversion_ejecutada")}
            />
          </Section>

          {/* Licencia ambiental */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-700">
              Licencia ambiental
            </h2>
            <CheckField
              label="Tiene licencia ambiental"
              value={form.licencia_ambiental}
              onChange={set("licencia_ambiental")}
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <TextField
                label="Autoridad ambiental"
                value={form.autoridad_ambiental}
                onChange={set("autoridad_ambiental")}
              />
              <TextField
                label="Resolución"
                value={form.resolucion_licencia_ambiental}
                onChange={set("resolucion_licencia_ambiental")}
              />
              <TextField
                label="Ruta PDF licencia"
                value={form.ruta_pdf_licencia_ambiental}
                onChange={set("ruta_pdf_licencia_ambiental")}
              />
            </div>
          </section>

          {/* PTO */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-700">
              PTO
            </h2>
            <CheckField
              label="Tiene PTO"
              value={form.pto}
              onChange={set("pto")}
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TextField
                label="Resolución aprobado ANM"
                value={form.resolucion_aprobado_anm}
                onChange={set("resolucion_aprobado_anm")}
              />
              <TextField
                label="Ruta PDF PTO"
                value={form.ruta_pdf_pto}
                onChange={set("ruta_pdf_pto")}
              />
            </div>
          </section>

          {/* Área y clasificación */}
          <Section title="Área y clasificación" cols={3}>
            <NumberField
              label="Área (ha)"
              value={form.area_ha}
              onChange={set("area_ha")}
            />
            <SelectField
              label="Clasificación"
              value={form.clasificacion}
              onChange={set("clasificacion")}
              options={CLASIFICACIONES_MINERIA}
            />
            <DateField
              label="Fecha de inscripción"
              value={form.fecha_inscripcion}
              onChange={set("fecha_inscripcion")}
            />
            <div className="md:col-span-3">
              <label className="mb-1 block text-xs font-medium text-neutral-600">Vértices del polígono</label>
              <textarea
                value={form.vertices_poligono}
                onChange={(e) => set("vertices_poligono")(e.target.value)}
                rows={3}
                placeholder="Ej: (lat1,lng1),(lat2,lng2),…"
                className={inputCls}
              />
            </div>
          </Section>

          {/* Observaciones */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-700">
              Observaciones
            </h2>
            <textarea
              value={form.observaciones}
              onChange={(e) => set("observaciones")(e.target.value)}
              rows={4}
              className={inputCls}
            />
          </section>

          {/* Save error banner */}
          {saveError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-800">{saveError}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pb-8">
            <Link
              href={`/admin/titulos-mineros/${tituloId}`}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
