"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import {
  DEPARTAMENTOS,
  MUNICIPIOS_POR_DEPARTAMENTO,
} from "@/shared/data/colombia-divipola";
import { CARS_POR_DEPARTAMENTO } from "@/shared/data/colombia-cars";

// ─── Types ───────────────────────────────────────────────────────────────────

type UserOut = {
  id: number;
  nombre1: string;
  apellido1: string;
  email: string;
  rol: "admin_gfd" | "titular" | "operario";
  is_active: boolean;
};

type MineralOut = {
  id: number;
  nombre: string;
  unidad_referencia: string | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

const zNullIfEmpty = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === "" ? null : v), schema);

const zNumNullIfEmpty = () =>
  z.preprocess((v) => {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : v;
  }, z.number().nullable());

const zIntNullIfEmpty = () =>
  z.preprocess((v) => {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : v;
  }, z.number().int().nullable());

const zBoolFromSelect = () =>
  z.preprocess(
    (v) => (v === "true" ? true : v === "false" ? false : null),
    z.boolean().nullable()
  );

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

const TIPOS_MINA = ["Cielo abierto", "Subterránea", "Mixta"];

const TIPOS_EXPLOTACION = [
  "Exploración",
  "Extracción",
  "Beneficio",
  "Extracción y beneficio",
  "Transporte",
];

const TIPOS_YACIMIENTO = [
  "Primario",
  "Secundario / Aluvial",
  "Veta",
  "Manto",
  "Diseminado",
  "Masivo",
];

const CLASIFICACIONES_MINERIA = [
  "Pequeña minería",
  "Mediana minería",
  "Gran minería",
];

// ─── Schema ───────────────────────────────────────────────────────────────────

const formSchema = z.object({
  id_titular: z.coerce.number().int().positive(),
  placa_mina: z.string().min(1, "La placa mina es requerida"),
  nombre_proyecto: zNullIfEmpty(z.string().nullable()).optional(),
  estado_titulo: zNullIfEmpty(z.string().nullable()).optional(),
  etapa_actual: zNullIfEmpty(z.string().nullable()).optional(),
  is_active: z.boolean().optional().nullable(),
  // Ubicación
  departamento: zNullIfEmpty(z.string().nullable()).optional(),
  municipio: zNullIfEmpty(z.string().nullable()).optional(),
  lat: zNumNullIfEmpty().optional(),
  lng: zNumNullIfEmpty().optional(),
  // Operador
  operador: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_operador: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_documento_operador: zNullIfEmpty(z.string().nullable()).optional(),
  numero_documento_operador: zNullIfEmpty(z.string().nullable()).optional(),
  // Características técnicas
  tipo_mina: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_explotacion: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_yacimiento: zNullIfEmpty(z.string().nullable()).optional(),
  reservas_minerales: zNumNullIfEmpty().optional(),
  vida_util: zIntNullIfEmpty().optional(),
  fecha_expiracion: zNullIfEmpty(z.string().nullable()).optional(),
  empleados: zIntNullIfEmpty().optional(),
  // Inversión
  inversion_global: zNumNullIfEmpty().optional(),
  inversion_ejecutada: zNumNullIfEmpty().optional(),
  // Licencia ambiental
  licencia_ambiental: zBoolFromSelect(),
  autoridad_ambiental: zNullIfEmpty(z.string().nullable()).optional(),
  resolucion_licencia_ambiental: zNullIfEmpty(z.string().nullable()).optional(),
  ruta_pdf_licencia_ambiental: zNullIfEmpty(z.string().nullable()).optional(),
  // PTO
  pto: zBoolFromSelect(),
  resolucion_aprobado_anm: zNullIfEmpty(z.string().nullable()).optional(),
  ruta_pdf_pto: zNullIfEmpty(z.string().nullable()).optional(),
  // Área y clasificación
  vertices_poligono: zNullIfEmpty(z.string().nullable()).optional(),
  area_ha: zNumNullIfEmpty().optional(),
  fecha_inscripcion: zNullIfEmpty(z.string().nullable()).optional(),
  clasificacion: zNullIfEmpty(z.string().nullable()).optional(),
  // Observaciones
  observaciones: zNullIfEmpty(z.string().nullable()).optional(),
});

type FormValues = z.output<typeof formSchema>;
type FormInputValues = z.input<typeof formSchema>;

// ─── Shared styles ────────────────────────────────────────────────────────────

const inputCls =
  "mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] " +
  "focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:bg-neutral-50 disabled:text-neutral-400";

const selectCls = inputCls;
const labelCls = "block text-sm font-medium text-[#2b313d]";
const errorCls = "mt-1 text-xs text-red-700";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 border-b border-black/5 pb-2 mb-2">
      {children}
    </h2>
  );
}

// ─── Page component ───────────────────────────────────────────────────────────

export default function AdminTitulosMinerosNewPage() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [selectedMinerales, setSelectedMinerales] = React.useState<number[]>([]);
  const [pdfLicenciaName, setPdfLicenciaName] = React.useState("");
  const [pdfPtoName, setPdfPtoName] = React.useState("");

  const token = getToken() ?? undefined;

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: async () => apiFetch<UserOut[]>("/users", { token }),
    enabled: !!token,
  });

  const mineralesQuery = useQuery({
    queryKey: ["minerales"],
    queryFn: async () => apiFetch<MineralOut[]>("/minerales", { token }),
    enabled: !!token,
  });

  const titulares = React.useMemo(
    () => (usersQuery.data ?? []).filter((u) => u.rol === "titular"),
    [usersQuery.data]
  );

  const minerales = mineralesQuery.data ?? [];

  function toggleMineral(id: number) {
    setSelectedMinerales((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  }

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormInputValues, any, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id_titular: undefined,
      placa_mina: "",
      nombre_proyecto: "",
      estado_titulo: "",
      etapa_actual: "",
      is_active: true,
      departamento: "",
      municipio: "",
      lat: null,
      lng: null,
      operador: "",
      tipo_operador: "",
      tipo_documento_operador: "",
      numero_documento_operador: "",
      tipo_mina: "",
      tipo_explotacion: "",
      tipo_yacimiento: "",
      reservas_minerales: null,
      vida_util: null,
      fecha_expiracion: "",
      empleados: null,
      inversion_global: null,
      inversion_ejecutada: null,
      licencia_ambiental: "" as any,
      autoridad_ambiental: "",
      resolucion_licencia_ambiental: "",
      ruta_pdf_licencia_ambiental: "",
      pto: "" as any,
      resolucion_aprobado_anm: "",
      ruta_pdf_pto: "",
      vertices_poligono: "",
      area_ha: null,
      fecha_inscripcion: "",
      clasificacion: "",
      observaciones: "",
    },
  });

  // Watched values for conditional rendering
  const watchDepartamento = watch("departamento") as string;
  const watchLicencia = watch("licencia_ambiental") as string;
  const watchPto = watch("pto") as string;

  const municipioOptions: string[] =
    watchDepartamento
      ? (MUNICIPIOS_POR_DEPARTAMENTO[watchDepartamento] ?? [])
      : [];

  const carOptions: string[] =
    watchDepartamento
      ? (CARS_POR_DEPARTAMENTO[watchDepartamento] ?? [])
      : [];

  // Reset municipio and autoridad when departamento changes
  React.useEffect(() => {
    setValue("municipio", "");
    setValue("autoridad_ambiental", "");
  }, [watchDepartamento, setValue]);

  const createMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      setFormError(null);
      const payload = {
        id_titular: values.id_titular,
        placa_mina: values.placa_mina,
        nombre_proyecto: values.nombre_proyecto ?? null,
        estado_titulo: values.estado_titulo ?? null,
        etapa_actual: values.etapa_actual ?? null,
        is_active: values.is_active ?? true,
        departamento: values.departamento ?? null,
        municipio: values.municipio ?? null,
        lat: values.lat ?? null,
        lng: values.lng ?? null,
        operador: values.operador ?? null,
        tipo_operador: values.tipo_operador ?? null,
        tipo_documento_operador: values.tipo_documento_operador ?? null,
        numero_documento_operador: values.numero_documento_operador ?? null,
        tipo_mina: values.tipo_mina ?? null,
        tipo_explotacion: values.tipo_explotacion ?? null,
        tipo_yacimiento: values.tipo_yacimiento ?? null,
        reservas_minerales: values.reservas_minerales ?? null,
        vida_util: values.vida_util ?? null,
        fecha_expiracion: values.fecha_expiracion ?? null,
        empleados: values.empleados ?? null,
        inversion_global: values.inversion_global ?? null,
        inversion_ejecutada: values.inversion_ejecutada ?? null,
        licencia_ambiental: values.licencia_ambiental ?? null,
        autoridad_ambiental: values.autoridad_ambiental ?? null,
        resolucion_licencia_ambiental: values.resolucion_licencia_ambiental ?? null,
        ruta_pdf_licencia_ambiental: values.ruta_pdf_licencia_ambiental ?? null,
        pto: values.pto ?? null,
        resolucion_aprobado_anm: values.resolucion_aprobado_anm ?? null,
        ruta_pdf_pto: values.ruta_pdf_pto ?? null,
        vertices_poligono: values.vertices_poligono ?? null,
        area_ha: values.area_ha ?? null,
        fecha_inscripcion: values.fecha_inscripcion ?? null,
        clasificacion: values.clasificacion ?? null,
        observaciones: values.observaciones ?? null,
      };

      const titulo = await apiFetch<{ id: number }>("/titulos-mineros", {
        token,
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (selectedMinerales.length > 0) {
        await apiFetch(`/titulos-mineros/${titulo.id}/minerales`, {
          token,
          method: "PUT",
          body: JSON.stringify({ minerales_ids: selectedMinerales }),
        });
      }

      return titulo;
    },
    onError: (err) => {
      if (!isApiError(err)) {
        setFormError("Error inesperado.");
        return;
      }
      if (err.kind === "Validation") {
        for (const [field, msgs] of Object.entries(err.fieldErrors ?? {})) {
          const message = Array.isArray(msgs) ? msgs[0] : String(msgs);
          setError(field as any, { type: "server", message });
        }
        return;
      }
      if (err.kind === "Network") {
        setFormError(err.message);
        return;
      }
      setFormError(`Error HTTP ${err.status}`);
    },
    onSuccess: () => {
      router.push("/admin/titulos-mineros");
    },
  });

  const onSubmit = (values: FormValues) => createMutation.mutate(values);

  return (
    <div className="p-6 max-w-5xl">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#2b313d]">
            Crear título minero
          </h1>
          <p className="mt-1 text-sm text-[#5b6472]">
            Registro administrativo de un nuevo título minero.
          </p>
        </div>
        <Link
          href="/admin/titulos-mineros"
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] hover:bg-black/[0.02]"
        >
          Volver
        </Link>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        {/* ── 1. Identificación ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>Identificación</SectionTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Titular */}
            <div>
              <label className={labelCls}>Titular *</label>
              <select className={selectCls} {...register("id_titular")} defaultValue="">
                <option value="" disabled>Selecciona un titular</option>
                {titulares.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre1} {u.apellido1} — {u.email}
                  </option>
                ))}
              </select>
              {errors.id_titular?.message && (
                <p className={errorCls}>{errors.id_titular.message as string}</p>
              )}
            </div>

            {/* Placa mina */}
            <div>
              <label className={labelCls}>Placa mina *</label>
              <input
                className={inputCls}
                {...register("placa_mina")}
                placeholder="Ej: HHG-09081"
              />
              {errors.placa_mina?.message && (
                <p className={errorCls}>{errors.placa_mina.message as string}</p>
              )}
            </div>

            {/* Nombre del proyecto */}
            <div>
              <label className={labelCls}>Nombre de la mina</label>
              <input
                className={inputCls}
                {...register("nombre_proyecto")}
                placeholder="Ej: Mina La Esperanza"
              />
            </div>

            {/* Estado del título */}
            <div>
              <label className={labelCls}>Estado del título</label>
              <select className={selectCls} {...register("estado_titulo")}>
                <option value="">— Sin especificar —</option>
                {ESTADOS_TITULO.map((e) => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </div>

            {/* Etapa actual */}
            <div>
              <label className={labelCls}>Etapa actual</label>
              <input
                className={inputCls}
                {...register("etapa_actual")}
                placeholder="Ej: Explotación"
              />
            </div>

            {/* Activo */}
            <div className="flex items-center gap-3 pt-6">
              <input
                type="checkbox"
                id="is_active"
                className="h-4 w-4 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
                {...register("is_active")}
                defaultChecked
              />
              <label htmlFor="is_active" className="text-sm font-medium text-[#2b313d]">
                Título activo
              </label>
            </div>
          </div>
        </section>

        {/* ── 2. Ubicación ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>Ubicación</SectionTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Departamento */}
            <div>
              <label className={labelCls}>Departamento</label>
              <select className={selectCls} {...register("departamento")}>
                <option value="">— Selecciona un departamento —</option>
                {DEPARTAMENTOS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Municipio */}
            <div>
              <label className={labelCls}>Municipio</label>
              <select
                className={selectCls}
                {...register("municipio")}
                disabled={!watchDepartamento}
              >
                <option value="">
                  {watchDepartamento
                    ? "— Selecciona un municipio —"
                    : "— Selecciona primero un departamento —"}
                </option>
                {municipioOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Latitud */}
            <div>
              <label className={labelCls}>Latitud</label>
              <input
                type="number"
                step="any"
                className={inputCls}
                {...register("lat")}
                placeholder="Ej: 6.12345"
              />
            </div>

            {/* Longitud */}
            <div>
              <label className={labelCls}>Longitud</label>
              <input
                type="number"
                step="any"
                className={inputCls}
                {...register("lng")}
                placeholder="Ej: -74.12345"
              />
            </div>
          </div>
        </section>

        {/* ── 3. Información del operador ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>Información del operador</SectionTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Nombre del operador */}
            <div>
              <label className={labelCls}>Nombre del operador</label>
              <input
                className={inputCls}
                {...register("operador")}
                placeholder="Nombre completo o razón social"
              />
            </div>

            {/* Tipo de operador */}
            <div>
              <label className={labelCls}>Tipo de operador</label>
              <select className={selectCls} {...register("tipo_operador")}>
                <option value="">— Sin especificar —</option>
                {TIPOS_OPERADOR.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Tipo de documento */}
            <div>
              <label className={labelCls}>Tipo de documento</label>
              <select className={selectCls} {...register("tipo_documento_operador")}>
                <option value="">— Sin especificar —</option>
                {TIPOS_DOCUMENTO.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Número de documento */}
            <div>
              <label className={labelCls}>Número de documento</label>
              <input
                className={inputCls}
                {...register("numero_documento_operador")}
                placeholder="Ej: 800123456-1"
              />
            </div>
          </div>
        </section>

        {/* ── 4. Características técnicas ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>Características técnicas</SectionTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Tipo de mina */}
            <div>
              <label className={labelCls}>Tipo de mina</label>
              <select className={selectCls} {...register("tipo_mina")}>
                <option value="">— Sin especificar —</option>
                {TIPOS_MINA.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Tipo de explotación */}
            <div>
              <label className={labelCls}>Tipo de explotación</label>
              <select className={selectCls} {...register("tipo_explotacion")}>
                <option value="">— Sin especificar —</option>
                {TIPOS_EXPLOTACION.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Tipo de yacimiento */}
            <div>
              <label className={labelCls}>Tipo de yacimiento</label>
              <select className={selectCls} {...register("tipo_yacimiento")}>
                <option value="">— Sin especificar —</option>
                {TIPOS_YACIMIENTO.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Reservas minerales */}
            <div>
              <label className={labelCls}>Reservas minerales</label>
              <input
                type="number"
                step="any"
                className={inputCls}
                {...register("reservas_minerales")}
                placeholder="Toneladas"
              />
            </div>

            {/* Vida útil */}
            <div>
              <label className={labelCls}>Vida útil (años)</label>
              <input
                type="number"
                step="1"
                min="0"
                className={inputCls}
                {...register("vida_util")}
                placeholder="Ej: 20"
              />
            </div>

            {/* Fecha de expiración */}
            <div>
              <label className={labelCls}>Fecha de expiración</label>
              <input
                type="date"
                className={inputCls}
                {...register("fecha_expiracion")}
              />
            </div>

            {/* Número de empleados */}
            <div>
              <label className={labelCls}>Número de empleados</label>
              <input
                type="number"
                step="1"
                min="0"
                className={inputCls}
                {...register("empleados")}
                placeholder="Ej: 45"
              />
            </div>
          </div>
        </section>

        {/* ── 5. Inversión ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>Inversión</SectionTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={labelCls}>Inversión global (COP)</label>
              <input
                type="number"
                step="any"
                min="0"
                className={inputCls}
                {...register("inversion_global")}
                placeholder="Ej: 500000000"
              />
            </div>
            <div>
              <label className={labelCls}>Inversión ejecutada (COP)</label>
              <input
                type="number"
                step="any"
                min="0"
                className={inputCls}
                {...register("inversion_ejecutada")}
                placeholder="Ej: 200000000"
              />
            </div>
          </div>
        </section>

        {/* ── 6. Minerales explotados ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-3">
          <SectionTitle>Minerales explotados</SectionTitle>
          {minerales.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No hay minerales registrados.{" "}
              <Link href="/admin/minerales" className="text-emerald-600 underline">
                Crear minerales
              </Link>{" "}
              primero.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {minerales.map((m) => (
                <label
                  key={m.id}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition-colors ${
                    selectedMinerales.includes(m.id)
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                      : "border-black/10 bg-white text-[#2b313d] hover:bg-neutral-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="accent-emerald-600"
                    checked={selectedMinerales.includes(m.id)}
                    onChange={() => toggleMineral(m.id)}
                  />
                  {m.nombre}
                  {m.unidad_referencia ? ` (${m.unidad_referencia})` : ""}
                </label>
              ))}
            </div>
          )}
        </section>

        {/* ── 7. Licencia ambiental ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>Licencia ambiental</SectionTitle>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={labelCls}>¿Tiene licencia ambiental?</label>
              <select className={selectCls} {...register("licencia_ambiental")}>
                <option value="">— Sin especificar —</option>
                <option value="true">Sí</option>
                <option value="false">No</option>
              </select>
            </div>
          </div>

          {watchLicencia === "true" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mt-2">
              {/* Autoridad ambiental */}
              <div>
                <label className={labelCls}>Autoridad ambiental</label>
                <select
                  className={selectCls}
                  {...register("autoridad_ambiental")}
                  disabled={!watchDepartamento}
                >
                  <option value="">
                    {watchDepartamento
                      ? "— Selecciona la CAR —"
                      : "— Selecciona un departamento primero —"}
                  </option>
                  {carOptions.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {!watchDepartamento && (
                  <p className="mt-1 text-xs text-amber-600">
                    Selecciona el departamento para filtrar las autoridades ambientales.
                  </p>
                )}
              </div>

              {/* Número de resolución */}
              <div>
                <label className={labelCls}>Número de resolución</label>
                <input
                  className={inputCls}
                  {...register("resolucion_licencia_ambiental")}
                  placeholder="Ej: Res. 1234 de 2020"
                />
              </div>

              {/* PDF resolución */}
              <div className="md:col-span-2">
                <label className={labelCls}>PDF resolución de licencia</label>
                <input
                  type="file"
                  accept=".pdf"
                  className={
                    "mt-1 block w-full text-sm text-neutral-500 " +
                    "file:mr-3 file:rounded-md file:border file:border-black/10 " +
                    "file:bg-white file:px-3 file:py-1.5 file:text-sm file:text-[#2b313d] " +
                    "file:hover:bg-neutral-50 cursor-pointer"
                  }
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setPdfLicenciaName(file.name);
                      setValue("ruta_pdf_licencia_ambiental", file.name);
                    }
                  }}
                />
                {pdfLicenciaName && (
                  <p className="mt-1 text-xs text-neutral-500">
                    Archivo seleccionado: <span className="font-medium">{pdfLicenciaName}</span>
                  </p>
                )}
                <p className="mt-1 text-xs text-amber-600">
                  Solo se guarda el nombre del archivo. La carga del PDF se habilitará próximamente.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ── 8. PTO ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>PTO — Plan de Trabajos y Obras</SectionTitle>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={labelCls}>¿Tiene PTO aprobado?</label>
              <select className={selectCls} {...register("pto")}>
                <option value="">— Sin especificar —</option>
                <option value="true">Sí</option>
                <option value="false">No</option>
              </select>
            </div>
          </div>

          {watchPto === "true" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mt-2">
              {/* Número de resolución PTO */}
              <div>
                <label className={labelCls}>Número de resolución PTO</label>
                <input
                  className={inputCls}
                  {...register("resolucion_aprobado_anm")}
                  placeholder="Ej: Res. ANM 5678 de 2021"
                />
              </div>

              {/* PDF PTO */}
              <div className="md:col-span-2">
                <label className={labelCls}>PDF del PTO</label>
                <input
                  type="file"
                  accept=".pdf"
                  className={
                    "mt-1 block w-full text-sm text-neutral-500 " +
                    "file:mr-3 file:rounded-md file:border file:border-black/10 " +
                    "file:bg-white file:px-3 file:py-1.5 file:text-sm file:text-[#2b313d] " +
                    "file:hover:bg-neutral-50 cursor-pointer"
                  }
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setPdfPtoName(file.name);
                      setValue("ruta_pdf_pto", file.name);
                    }
                  }}
                />
                {pdfPtoName && (
                  <p className="mt-1 text-xs text-neutral-500">
                    Archivo seleccionado: <span className="font-medium">{pdfPtoName}</span>
                  </p>
                )}
                <p className="mt-1 text-xs text-amber-600">
                  Solo se guarda el nombre del archivo. La carga del PDF se habilitará próximamente.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ── 9. Área y clasificación ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-4">
          <SectionTitle>Área y clasificación</SectionTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className={labelCls}>Área (ha)</label>
              <input
                type="number"
                step="any"
                min="0"
                className={inputCls}
                {...register("area_ha")}
                placeholder="Ej: 150.5"
              />
            </div>
            <div>
              <label className={labelCls}>Clasificación</label>
              <select className={selectCls} {...register("clasificacion")}>
                <option value="">— Sin especificar —</option>
                {CLASIFICACIONES_MINERIA.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Fecha de inscripción</label>
              <input
                type="date"
                className={inputCls}
                {...register("fecha_inscripcion")}
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelCls}>Vértices del polígono</label>
              <textarea
                className={inputCls + " resize-none"}
                rows={3}
                {...register("vertices_poligono")}
                placeholder="Ej: (lat1,lng1),(lat2,lng2),…"
              />
            </div>
          </div>
        </section>

        {/* ── 10. Observaciones ── */}
        <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm space-y-3">
          <SectionTitle>Observaciones</SectionTitle>
          <textarea
            className={inputCls + " resize-none"}
            rows={4}
            {...register("observaciones")}
            placeholder="Notas adicionales sobre el título minero…"
          />
        </section>

        {/* ── Acciones ── */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <Link
            href="/admin/titulos-mineros"
            className="rounded-md border border-black/10 bg-white px-4 py-2 text-sm text-[#2b313d] hover:bg-black/[0.02]"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || createMutation.isPending}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {createMutation.isPending ? "Guardando…" : "Crear título"}
          </button>
        </div>
      </form>
    </div>
  );
}
