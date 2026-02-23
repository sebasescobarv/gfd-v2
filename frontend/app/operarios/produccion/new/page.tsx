"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getMeApi } from "@/features/auth/me.api";
import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type Option = { id: number; label: string };

function decodeJwtPayload(token: string): any | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export default function NewProduccionPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [turnos, setTurnos] = useState<Option[]>([]);

  // IDs auto (desde JWT)
  const [fixedIds, setFixedIds] = useState<{
    id_titulo_minero: number | null;
    id_frente_produccion: number | null;
    id_mineral: number | null;
  }>({
    id_titulo_minero: null,
    id_frente_produccion: null,
    id_mineral: null,
  });

  const [form, setForm] = useState({
    id_turno: "",
    cantidad_bruto: "",
    unidad_cantidad_bruto: "",
    cantidad_puro: "",
    unidad_cantidad_puro: "",
    ley_mineral: "",
    observaciones: "",
  });

  // auth + cargar turnos + leer IDs desde JWT
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const me = await getMeApi();
        if (me.rol !== "operario") {
          router.replace("/unauthorized");
          return;
        }

        const token = getToken();
        const payload = token ? decodeJwtPayload(token) : null;

        // Intentamos leer IDs “esperables”. Si el backend usa otros nombres, aquí tocaría ajustarlos
        // (pero eso ya depende de cómo firmen el JWT).
        const idTitulo = payload?.id_titulo_minero ?? payload?.id_titulo_principal ?? payload?.id_titulo;
        const idFrente = payload?.id_frente_produccion ?? payload?.id_frente ?? payload?.id_frente_principal;
        const idMineral = payload?.id_mineral;

        if (mounted) {
          setFixedIds({
            id_titulo_minero: typeof idTitulo === "number" ? idTitulo : idTitulo ? Number(idTitulo) : null,
            id_frente_produccion: typeof idFrente === "number" ? idFrente : idFrente ? Number(idFrente) : null,
            id_mineral: typeof idMineral === "number" ? idMineral : idMineral ? Number(idMineral) : null,
          });
        }

        const turnosRes = await apiFetch<any[]>("/turnos");

        if (!mounted) return;

        setTurnos(
          turnosRes.map((t) => ({
            id: t.id,
            label: `${t.tipo} (${t.hora_inicio} - ${t.hora_fin})`,
          }))
        );
      } catch (e: any) {
        setError(e?.message || "Error cargando datos");
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  const canSubmit = useMemo(() => {
    return (
      fixedIds.id_titulo_minero &&
      fixedIds.id_frente_produccion &&
      fixedIds.id_mineral &&
      form.id_turno &&
      form.cantidad_bruto &&
      form.unidad_cantidad_bruto &&
      form.cantidad_puro &&
      form.unidad_cantidad_puro
    );
  }, [fixedIds, form]);

  function update<K extends keyof typeof form>(k: K, v: string) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Validación requerida por OpenAPI + IDs auto
    if (!fixedIds.id_titulo_minero || !fixedIds.id_frente_produccion || !fixedIds.id_mineral) {
      setError(
        "No fue posible determinar automáticamente Título/Frente/Mineral para este operario. " +
          "El backend debe incluir estos IDs en el JWT (claims) o exponer un endpoint para obtenerlos."
      );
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
      const body: any = {
        id_titulo_minero: fixedIds.id_titulo_minero,
        id_frente_produccion: fixedIds.id_frente_produccion,
        id_turno: Number(form.id_turno),
        id_mineral: fixedIds.id_mineral,
        // Fecha automática: el operario no la elige
        fecha_produccion: new Date().toISOString(),
        cantidad_bruto: Number(form.cantidad_bruto),
        unidad_cantidad_bruto: form.unidad_cantidad_bruto,
        cantidad_puro: Number(form.cantidad_puro),
        unidad_cantidad_puro: form.unidad_cantidad_puro,
      };

      if (form.ley_mineral) body.ley_mineral = Number(form.ley_mineral);
      if (form.observaciones) body.observaciones = form.observaciones;

      const created = await apiFetch<any>("/produccion", {
        method: "POST",
        body: JSON.stringify(body),
      });

      router.push(`/operarios/produccion/${created.id}`);
    } catch (e: any) {
      setError(e?.message || "Error creando producción");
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

        <h1 className="text-xl font-semibold text-neutral-900 mt-2">
          Nueva producción
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Título, frente, mineral y fecha se registran automáticamente.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-neutral-200 bg-white p-6 max-w-3xl space-y-4"
      >
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
          <div className="font-medium text-neutral-900">Datos automáticos</div>
          <div className="mt-1">
            <span className="text-neutral-600">Título:</span>{" "}
            {fixedIds.id_titulo_minero ? `#${fixedIds.id_titulo_minero}` : "—"}
            {" · "}
            <span className="text-neutral-600">Frente:</span>{" "}
            {fixedIds.id_frente_produccion ? `#${fixedIds.id_frente_produccion}` : "—"}
            {" · "}
            <span className="text-neutral-600">Mineral:</span>{" "}
            {fixedIds.id_mineral ? `#${fixedIds.id_mineral}` : "—"}
            {" · "}
            <span className="text-neutral-600">Fecha:</span> Automática al guardar
          </div>
        </div>

        {/* turno */}
        <Select
          label="Turno"
          value={form.id_turno}
          onChange={(v) => update("id_turno", v)}
          options={turnos}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Cantidad bruto"
            type="number"
            value={form.cantidad_bruto}
            onChange={(v) => update("cantidad_bruto", v)}
          />
          <Input
            label="Unidad bruto"
            value={form.unidad_cantidad_bruto}
            onChange={(v) => update("unidad_cantidad_bruto", v)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Cantidad puro"
            type="number"
            value={form.cantidad_puro}
            onChange={(v) => update("cantidad_puro", v)}
          />
          <Input
            label="Unidad puro"
            value={form.unidad_cantidad_puro}
            onChange={(v) => update("unidad_cantidad_puro", v)}
          />
        </div>

        <Input
          label="Ley mineral (opcional)"
          type="number"
          value={form.ley_mineral}
          onChange={(v) => update("ley_mineral", v)}
        />

        <Textarea
          label="Observaciones"
          value={form.observaciones}
          onChange={(v) => update("observaciones", v)}
        />

        <button
          disabled={saving || !canSubmit}
          className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Crear producción"}
        </button>

        {!fixedIds.id_titulo_minero || !fixedIds.id_frente_produccion || !fixedIds.id_mineral ? (
          <div className="text-xs text-neutral-500">
            Para cumplir el OpenAPI de <code>POST /produccion</code>, necesitamos
            <code> id_titulo_minero</code>, <code>id_frente_produccion</code> y{" "}
            <code>id_mineral</code>. Como el backend devuelve 403 en{" "}
            <code>GET /titulos-mineros</code>, estos IDs deben venir en el JWT o el
            backend debe exponer un endpoint para obtenerlos.
          </div>
        ) : null}
      </form>
    </main>
  );
}

/* ================= COMPONENTES UI ================= */

function Input({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium text-neutral-700 mb-1">{label}</div>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
      />
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium text-neutral-700 mb-1">{label}</div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        rows={3}
      />
    </label>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium text-neutral-700 mb-1">{label}</div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
      >
        <option value="">Seleccionar...</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
