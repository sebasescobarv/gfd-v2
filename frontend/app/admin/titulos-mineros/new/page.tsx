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

const formSchema = z.object({
  id_titular: z.coerce.number().int().positive(),
  placa_mina: z.string().min(1, "La placa mina es requerida"),
  nombre_proyecto: zNullIfEmpty(z.string().nullable()).optional(),
  operador: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_operador: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_documento_operador: zNullIfEmpty(z.string().nullable()).optional(),
  numero_documento_operador: zNullIfEmpty(z.string().nullable()).optional(),
  etapa_actual: zNullIfEmpty(z.string().nullable()).optional(),
  departamento: zNullIfEmpty(z.string().nullable()).optional(),
  municipio: zNullIfEmpty(z.string().nullable()).optional(),
  lat: zNumNullIfEmpty().optional(),
  lng: zNumNullIfEmpty().optional(),
  reservas_minerales: zNumNullIfEmpty().optional(),
  vida_util: zIntNullIfEmpty().optional(),
  inversion_global: zNumNullIfEmpty().optional(),
  inversion_ejecutada: zNumNullIfEmpty().optional(),
  empleados: zIntNullIfEmpty().optional(),
  tipo_mina: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_explotacion: zNullIfEmpty(z.string().nullable()).optional(),
  tipo_yacimiento: zNullIfEmpty(z.string().nullable()).optional(),
  fecha_expiracion: zNullIfEmpty(z.string().nullable()).optional(),
  licencia_ambiental: z.boolean().optional().nullable(),
  autoridad_ambiental: zNullIfEmpty(z.string().nullable()).optional(),
  resolucion_licencia_ambiental: zNullIfEmpty(z.string().nullable()).optional(),
  ruta_pdf_licencia_ambiental: zNullIfEmpty(z.string().nullable()).optional(),
  pto: z.boolean().optional().nullable(),
  resolucion_aprobado_anm: zNullIfEmpty(z.string().nullable()).optional(),
  ruta_pdf_pto: zNullIfEmpty(z.string().nullable()).optional(),
  estado_titulo: zNullIfEmpty(z.string().nullable()).optional(),
  observaciones: zNullIfEmpty(z.string().nullable()).optional(),
  is_active: z.boolean().optional().nullable(),
});

type FormValues = z.output<typeof formSchema>;
type FormInputValues = z.input<typeof formSchema>;

export default function AdminTitulosMinerosNewPage() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [selectedMinerales, setSelectedMinerales] = React.useState<number[]>([]);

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

  const titulares = React.useMemo(() => {
    return (usersQuery.data ?? []).filter((u) => u.rol === "titular");
  }, [usersQuery.data]);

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
    formState: { errors, isSubmitting },
  } = useForm<FormInputValues, any, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id_titular: undefined,
      placa_mina: "",
      nombre_proyecto: "",
      operador: "",
      tipo_operador: "",
      tipo_documento_operador: "",
      numero_documento_operador: "",
      etapa_actual: "",
      departamento: "",
      municipio: "",
      lat: null,
      lng: null,
      reservas_minerales: null,
      vida_util: null,
      inversion_global: null,
      inversion_ejecutada: null,
      empleados: null,
      tipo_mina: "",
      tipo_explotacion: "",
      tipo_yacimiento: "",
      fecha_expiracion: "",
      licencia_ambiental: null,
      autoridad_ambiental: "",
      resolucion_licencia_ambiental: "",
      ruta_pdf_licencia_ambiental: "",
      pto: null,
      resolucion_aprobado_anm: "",
      ruta_pdf_pto: "",
      estado_titulo: "",
      observaciones: "",
      is_active: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      setFormError(null);
      const payload = {
        id_titular: values.id_titular,
        placa_mina: values.placa_mina,
        nombre_proyecto: values.nombre_proyecto ?? null,
        operador: values.operador ?? null,
        tipo_operador: values.tipo_operador ?? null,
        tipo_documento_operador: values.tipo_documento_operador ?? null,
        numero_documento_operador: values.numero_documento_operador ?? null,
        etapa_actual: values.etapa_actual ?? null,
        departamento: values.departamento ?? null,
        municipio: values.municipio ?? null,
        lat: values.lat ?? null,
        lng: values.lng ?? null,
        reservas_minerales: values.reservas_minerales ?? null,
        tipo_mina: values.tipo_mina ?? null,
        tipo_explotacion: values.tipo_explotacion ?? null,
        vida_util: values.vida_util ?? null,
        fecha_expiracion: values.fecha_expiracion ?? null,
        licencia_ambiental: values.licencia_ambiental ?? null,
        autoridad_ambiental: values.autoridad_ambiental ?? null,
        resolucion_licencia_ambiental: values.resolucion_licencia_ambiental ?? null,
        ruta_pdf_licencia_ambiental: values.ruta_pdf_licencia_ambiental ?? null,
        inversion_global: values.inversion_global ?? null,
        inversion_ejecutada: values.inversion_ejecutada ?? null,
        empleados: values.empleados ?? null,
        tipo_yacimiento: values.tipo_yacimiento ?? null,
        pto: values.pto ?? null,
        resolucion_aprobado_anm: values.resolucion_aprobado_anm ?? null,
        ruta_pdf_pto: values.ruta_pdf_pto ?? null,
        estado_titulo: values.estado_titulo ?? null,
        observaciones: values.observaciones ?? null,
        is_active: values.is_active ?? null,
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
      if (!isApiError(err)) { setFormError("Error inesperado."); return; }
      if (err.kind === "Validation") {
        for (const [field, msgs] of Object.entries(err.fieldErrors ?? {})) {
          const message = Array.isArray(msgs) ? msgs[0] : String(msgs);
          setError(field as any, { type: "server", message });
        }
        return;
      }
      if (err.kind === "Network") { setFormError(err.message); return; }
      setFormError(`Error HTTP ${err.status}`);
    },
    onSuccess: () => {
      router.push("/admin/titulos-mineros");
    },
  });

  const onSubmit = (values: FormValues) => createMutation.mutate(values);

  return (
    <div className="p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#2b313d]">Crear título minero</h1>
          <p className="mt-1 text-sm text-[#5b6472]">Registro administrativo de un nuevo título minero.</p>
        </div>
        <Link href="/admin/titulos-mineros" className="rounded-md border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] hover:bg-black/[0.02]">
          Volver
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="rounded-xl border border-black/10 bg-white p-6 shadow-sm space-y-6">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Titular *</label>
            <select className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("id_titular")} defaultValue="">
              <option value="" disabled>Selecciona un titular</option>
              {titulares.map((u) => (
                <option key={u.id} value={u.id}>{u.nombre1} {u.apellido1} — {u.email}</option>
              ))}
            </select>
            {errors.id_titular?.message && <p className="mt-1 text-xs text-red-700">{errors.id_titular.message as string}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Placa mina *</label>
            <input className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("placa_mina")} placeholder="Ej: ABC-123" />
            {errors.placa_mina?.message && <p className="mt-1 text-xs text-red-700">{errors.placa_mina.message as string}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Nombre de la mina</label>
            <input className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("nombre_proyecto")} placeholder="Ej: Mina La Esperanza" />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Departamento</label>
            <input className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("departamento")} placeholder="Ej: Antioquia" />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Municipio</label>
            <input className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("municipio")} placeholder="Ej: Segovia" />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Estado del título</label>
            <input className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("estado_titulo")} placeholder="Ej: Vigente" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Lat</label>
            <input type="number" step="any" className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("lat")} placeholder="Ej: 6.12345" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#2b313d]">Lng</label>
            <input type="number" step="any" className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#2b313d] focus:outline-none focus:ring-2 focus:ring-emerald-200" {...register("lng")} placeholder="Ej: -74.12345" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#2b313d] mb-2">Minerales explotados</label>
          {minerales.length === 0 ? (
            <p className="text-sm text-neutral-500">No hay minerales registrados. <Link href="/admin/minerales" className="text-emerald-600 underline">Crear minerales</Link> primero.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {minerales.map((m) => (
                <label key={m.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition-colors ${selectedMinerales.includes(m.id) ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-black/10 bg-white text-[#2b313d] hover:bg-neutral-50"}`}>
                  <input type="checkbox" className="accent-emerald-600" checked={selectedMinerales.includes(m.id)} onChange={() => toggleMineral(m.id)} />
                  {m.nombre}{m.unidad_referencia ? ` (${m.unidad_referencia})` : ""}
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link href="/admin/titulos-mineros" className="rounded-md border border-black/10 bg-white px-4 py-2 text-sm text-[#2b313d] hover:bg-black/[0.02]">
            Cancelar
          </Link>
          <button type="submit" disabled={isSubmitting || createMutation.isPending} className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
            {createMutation.isPending ? "Guardando…" : "Crear título"}
          </button>
        </div>
      </form>
    </div>
  );
}
