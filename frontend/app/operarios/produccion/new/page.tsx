// frontend/app/operarios/produccion/new/page.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { apiFetch, type ApiError } from "@/shared/api/client";
import { getMeApi } from "@/features/auth/me.api";

type ProduccionContexto = {
  id_operario: number;
  id_titulo_minero: number;
  id_frente_produccion: number;
  id_mineral: number;
  turnos: Array<{ id: number }>;
};

type ProduccionCreateResponse = {
  id: number;
};

type FormState = {
  id_turno: string;
  cantidad_bruto: string;
  unidad_cantidad_bruto: string;
  cantidad_puro: string;
  unidad_cantidad_puro: string;
  ley_mineral: string;
  observaciones: string;
};

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

export default function OperariosProduccionNewPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contexto, setContexto] = useState<ProduccionContexto | null>(null);

  const [form, setForm] = useState<FormState>({
    id_turno: "",
    cantidad_bruto: "",
    unidad_cantidad_bruto: "",
    cantidad_puro: "",
    unidad_cantidad_puro: "",
    ley_mineral: "",
    observaciones: "",
  });

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const me = await getMeApi();
        if (!mounted) return;

        if (me.rol !== "operario") {
          router.replace("/unauthorized");
          return;
        }

        const data = await apiFetch<ProduccionContexto>("/produccion/contexto");
        if (!mounted) return;

        setContexto(data);

        if (data.turnos.length === 1) {
          setForm((prev) => ({
            ...prev,
            id_turno: String(data.turnos[0].id),
          }));
        }
      } catch (e: unknown) {
        if (!mounted) return;

        const apiError = isApiError(e) ? e : null;

        if (apiError?.kind === "Validation") {
          setError("No fue posible cargar el contexto de producción.");
        } else if (apiError?.kind === "Network") {
          setError(apiError.message);
        } else if (apiError?.kind === "Forbidden") {
          setError("No tienes permisos para registrar producción.");
        } else {
          setError("No fue posible cargar el contexto de producción.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  const canSubmit = useMemo(() => {
    return (
      !!contexto &&
      !!form.id_turno &&
      !!form.cantidad_bruto &&
      !!form.unidad_cantidad_bruto &&
      !!form.cantidad_puro &&
      !!form.unidad_cantidad_puro
    );
  }, [contexto, form]);

  function update<K extends keyof FormState>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!contexto) {
      setError("No fue posible cargar el contexto de producción.");
      return;
    }

    if (
      !form.id_turno ||
      !form.cantidad_bruto ||
      !form.unidad_cantidad_bruto ||
      !form.cantidad_puro ||
      !form.unidad_cantidad_puro
    ) {
      setError("Completa todos los campos obligatorios");
      return;
    }

    setSaving(true);

    try {
      const body = {
        id_turno: Number(form.id_turno),
        cantidad_bruto: Number(form.cantidad_bruto),
        unidad_cantidad_bruto: form.unidad_cantidad_bruto,
        cantidad_puro: Number(form.cantidad_puro),
        unidad_cantidad_puro: form.unidad_cantidad_puro,
        ley_mineral: form.ley_mineral ? Number(form.ley_mineral) : 0,
        observaciones: form.observaciones || "",
      };

      const created = await apiFetch<ProduccionCreateResponse>("/produccion", {
        method: "POST",
        body: JSON.stringify(body),
      });

      router.push(`/operarios/produccion/${created.id}`);
    } catch (e: unknown) {
      const apiError = isApiError(e) ? e : null;

      if (apiError?.kind === "Validation") {
        const firstFieldError = Object.values(apiError.fieldErrors)[0]?.[0];
        setError(firstFieldError ?? "Error de validación al crear la producción");
      } else if (apiError?.kind === "Network") {
        setError(apiError.message);
      } else if (apiError?.kind === "Forbidden") {
        setError("No tienes permisos para registrar producción.");
      } else {
        setError("Error creando producción");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="p-6 text-sm text-neutral-600">Cargando...</main>;
  }

  return (
    <main className="p-6">
      <div className="mb-6">
        <Link
          href="/operarios/produccion"
          className="text-sm text-neutral-500 hover:text-neutral-800"
        >
          ← Volver
        </Link>

        <h1 className="mt-2 text-xl font-semibold text-neutral-900">
          Nueva producción
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Título, frente, mineral y operario se cargan automáticamente.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-neutral-200 bg-white p-6 max-w-3xl"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <div className="text-xs font-medium text-neutral-600">Operario</div>
            <div className="mt-1 text-sm text-neutral-900">
              {contexto?.id_operario ? `#${contexto.id_operario}` : "—"}
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <div className="text-xs font-medium text-neutral-600">
              Título minero
            </div>
            <div className="mt-1 text-sm text-neutral-900">
              {contexto?.id_titulo_minero ? `#${contexto.id_titulo_minero}` : "—"}
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <div className="text-xs font-medium text-neutral-600">
              Frente de producción
            </div>
            <div className="mt-1 text-sm text-neutral-900">
              {contexto?.id_frente_produccion
                ? `#${contexto.id_frente_produccion}`
                : "—"}
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <div className="text-xs font-medium text-neutral-600">Mineral</div>
            <div className="mt-1 text-sm text-neutral-900">
              {contexto?.id_mineral ? `#${contexto.id_mineral}` : "—"}
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-neutral-800">
              Turno *
            </label>
            <select
              value={form.id_turno}
              onChange={(e) => update("id_turno", e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-400"
            >
              <option value="">Selecciona un turno</option>
              {contexto?.turnos?.map((turno) => (
                <option key={turno.id} value={turno.id}>
                  Turno #{turno.id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800">
              Cantidad bruto *
            </label>
            <input
              type="number"
              step="any"
              value={form.cantidad_bruto}
              onChange={(e) => update("cantidad_bruto", e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800">
              Unidad cantidad bruto *
            </label>
            <input
              type="text"
              value={form.unidad_cantidad_bruto}
              onChange={(e) => update("unidad_cantidad_bruto", e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800">
              Cantidad puro *
            </label>
            <input
              type="number"
              step="any"
              value={form.cantidad_puro}
              onChange={(e) => update("cantidad_puro", e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800">
              Unidad cantidad puro *
            </label>
            <input
              type="text"
              value={form.unidad_cantidad_puro}
              onChange={(e) => update("unidad_cantidad_puro", e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800">
              Ley mineral
            </label>
            <input
              type="number"
              step="any"
              value={form.ley_mineral}
              onChange={(e) => update("ley_mineral", e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-400"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-neutral-800">
            Observaciones
          </label>
          <textarea
            value={form.observaciones}
            onChange={(e) => update("observaciones", e.target.value)}
            rows={4}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-400"
          />
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center gap-3">
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar producción"}
          </button>

          <Link
            href="/operarios/produccion"
            className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </main>
  );
}