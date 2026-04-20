"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

// ── Types ─────────────────────────────────────────────────────────────────────

type ProduccionContexto = {
  id_operario: number;
  id_titulo_minero: number;
  id_mineral: number | null;
  minerales_ids: number[];
};

type MineralItem = {
  id: number;
  nombre: string;
};

type ProduccionCrudaRow = {
  id: number;
  titulo_nombre: string;
  titulo_placa: string;
  fecha: string;
  cantidad_toneladas: number;
};

type ProduccionMineralRow = {
  id: number;
  titulo_nombre: string;
  titulo_placa: string;
  mineral_nombre: string;
  fecha: string;
  cantidad_gramos: number;
};

function formatFecha(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(d);
}

function todayLocal() {
  return new Date().toISOString().slice(0, 16);
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function OperariosProduccionPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [token, setTokenState] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setTokenState(getToken());
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    if (!token) router.replace("/login");
  }, [token, router]);

  // ── Shared context ───────────────────────────────────────────────────────

  const contextoQ = useQuery({
    queryKey: ["produccion-contexto"],
    enabled: !!token,
    queryFn: () =>
      apiFetch<ProduccionContexto>("/produccion/contexto", { token: token! }),
  });

  const mineralesQ = useQuery({
    queryKey: ["minerales"],
    enabled: !!token,
    queryFn: () =>
      apiFetch<MineralItem[]>("/minerales", { token: token! }),
  });

  // ── Producción cruda ─────────────────────────────────────────────────────

  const crudaQ = useQuery({
    queryKey: ["produccion-cruda", "operario"],
    enabled: !!token,
    queryFn: () =>
      apiFetch<ProduccionCrudaRow[]>("/produccion/cruda", { token: token! }),
  });

  const [crudaForm, setCrudaForm] = useState({
    fecha: todayLocal(),
    cantidad_toneladas: "",
    observaciones: "",
  });
  const [crudaError, setCrudaError] = useState<string | null>(null);
  const [crudaOk, setCrudaOk] = useState(false);

  const crudaMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch("/produccion/cruda", {
        token: token!,
        method: "POST",
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["produccion-cruda", "operario"] });
      setCrudaForm({ fecha: todayLocal(), cantidad_toneladas: "", observaciones: "" });
      setCrudaError(null);
      setCrudaOk(true);
      setTimeout(() => setCrudaOk(false), 3000);
    },
    onError: (err: Error) => {
      setCrudaError(err.message);
      setCrudaOk(false);
    },
  });

  function handleCrudaSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCrudaError(null);
    crudaMutation.mutate({
      cantidad_toneladas: Number(crudaForm.cantidad_toneladas),
      observaciones: crudaForm.observaciones || null,
    } as Record<string, unknown>);
  }

  // ── Producción mineral ───────────────────────────────────────────────────

  const mineralQ = useQuery({
    queryKey: ["produccion-mineral", "operario"],
    enabled: !!token,
    queryFn: () =>
      apiFetch<ProduccionMineralRow[]>("/produccion/mineral", { token: token! }),
  });

  const defaultMineral = contextoQ.data?.id_mineral
    ? String(contextoQ.data.id_mineral)
    : "";

  const [mineralForm, setMineralForm] = useState({
    id_mineral: "",
    fecha: todayLocal(),
    cantidad_gramos: "",
    observaciones: "",
  });
  const [mineralError, setMineralError] = useState<string | null>(null);
  const [mineralOk, setMineralOk] = useState(false);

  // Pre-fill mineral id when context loads
  useEffect(() => {
    if (defaultMineral && !mineralForm.id_mineral) {
      setMineralForm((f) => ({ ...f, id_mineral: defaultMineral }));
    }
  }, [defaultMineral]); // eslint-disable-line react-hooks/exhaustive-deps

  const mineralMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch("/produccion/mineral", {
        token: token!,
        method: "POST",
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["produccion-mineral", "operario"] });
      setMineralForm({
        id_mineral: defaultMineral,
        fecha: todayLocal(),
        cantidad_gramos: "",
        observaciones: "",
      });
      setMineralError(null);
      setMineralOk(true);
      setTimeout(() => setMineralOk(false), 3000);
    },
    onError: (err: Error) => {
      setMineralError(err.message);
      setMineralOk(false);
    },
  });

  function handleMineralSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMineralError(null);
    mineralMutation.mutate({
      id_mineral: Number(mineralForm.id_mineral),
      cantidad_gramos: Number(mineralForm.cantidad_gramos),
      observaciones: mineralForm.observaciones || null,
    } as Record<string, unknown>);
  }

  if (token === undefined) return null;

  const mineralesIds = contextoQ.data?.minerales_ids ?? [];
  const minerales = (mineralesQ.data ?? []).filter(
    (m) => mineralesIds.length === 0 || mineralesIds.includes(m.id)
  );

  return (
    <div className="p-6 space-y-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Registrar producción
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Tu título minero y operario se asignan automáticamente.
          </p>
        </div>
        <Link
          href="/operarios"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm hover:bg-neutral-50"
        >
          Volver
        </Link>
      </div>

      {/* ── Sección A — Producción cruda ─────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
            A
          </span>
          <h2 className="text-lg font-semibold text-neutral-900">
            Producción cruda
          </h2>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">
            toneladas
          </span>
        </div>

        {/* Historial crudo */}
        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm overflow-x-auto">
          {crudaQ.isLoading ? (
            <p className="p-4 text-sm text-neutral-500">Cargando...</p>
          ) : (crudaQ.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-neutral-500">
              Aún no tienes registros de producción cruda.
            </p>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-left">
                  <th className="px-4 py-3 font-medium text-neutral-700">Fecha</th>
                  <th className="px-4 py-3 font-medium text-neutral-700">Título minero</th>
                  <th className="px-4 py-3 font-medium text-neutral-700 text-right">
                    Cantidad (t)
                  </th>
                </tr>
              </thead>
              <tbody>
                {(crudaQ.data ?? []).map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-neutral-100 last:border-0"
                  >
                    <td className="px-4 py-3 text-neutral-800">
                      {formatFecha(row.fecha)}
                    </td>
                    <td className="px-4 py-3 text-neutral-800">
                      {row.titulo_nombre}{" "}
                      <span className="text-neutral-400">({row.titulo_placa})</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-neutral-800">
                      {row.cantidad_toneladas.toLocaleString("es-CO")} t
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Formulario crudo */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-neutral-700">
            Nuevo registro de producción cruda
          </h3>
          <form
            onSubmit={handleCrudaSubmit}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Fecha
              </label>
              <input
                type="datetime-local"
                required
                value={crudaForm.fecha}
                onChange={(e) =>
                  setCrudaForm((f) => ({ ...f, fecha: e.target.value }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Cantidad (toneladas)
              </label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                required
                placeholder="Ej: 12.5"
                value={crudaForm.cantidad_toneladas}
                onChange={(e) =>
                  setCrudaForm((f) => ({
                    ...f,
                    cantidad_toneladas: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Observaciones (opcional)
              </label>
              <input
                type="text"
                maxLength={255}
                placeholder="Notas adicionales..."
                value={crudaForm.observaciones}
                onChange={(e) =>
                  setCrudaForm((f) => ({ ...f, observaciones: e.target.value }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
            </div>

            <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-3">
              {crudaError && (
                <p className="text-sm text-red-600">{crudaError}</p>
              )}
              {crudaOk && (
                <p className="text-sm text-emerald-600">
                  Producción cruda registrada correctamente.
                </p>
              )}
              <button
                type="submit"
                disabled={crudaMutation.isPending}
                className="ml-auto rounded-xl bg-amber-500 px-5 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-50"
              >
                {crudaMutation.isPending ? "Registrando..." : "Registrar"}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ── Sección B — Producción de mineral de interés ─────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
            B
          </span>
          <h2 className="text-lg font-semibold text-neutral-900">
            Producción de mineral de interés
          </h2>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">
            gramos
          </span>
        </div>

        {/* Historial mineral */}
        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm overflow-x-auto">
          {mineralQ.isLoading ? (
            <p className="p-4 text-sm text-neutral-500">Cargando...</p>
          ) : (mineralQ.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-neutral-500">
              Aún no tienes registros de producción de mineral.
            </p>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-left">
                  <th className="px-4 py-3 font-medium text-neutral-700">Fecha</th>
                  <th className="px-4 py-3 font-medium text-neutral-700">Título minero</th>
                  <th className="px-4 py-3 font-medium text-neutral-700">Mineral</th>
                  <th className="px-4 py-3 font-medium text-neutral-700 text-right">
                    Cantidad (g)
                  </th>
                </tr>
              </thead>
              <tbody>
                {(mineralQ.data ?? []).map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-neutral-100 last:border-0"
                  >
                    <td className="px-4 py-3 text-neutral-800">
                      {formatFecha(row.fecha)}
                    </td>
                    <td className="px-4 py-3 text-neutral-800">
                      {row.titulo_nombre}{" "}
                      <span className="text-neutral-400">({row.titulo_placa})</span>
                    </td>
                    <td className="px-4 py-3 text-neutral-800">{row.mineral_nombre}</td>
                    <td className="px-4 py-3 text-right font-mono text-neutral-800">
                      {row.cantidad_gramos.toLocaleString("es-CO")} g
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Formulario mineral */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-neutral-700">
            Nuevo registro de producción de mineral
          </h3>
          <form
            onSubmit={handleMineralSubmit}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Tipo de mineral
              </label>
              <select
                required
                value={mineralForm.id_mineral}
                onChange={(e) =>
                  setMineralForm((f) => ({ ...f, id_mineral: e.target.value }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              >
                <option value="">Seleccionar mineral...</option>
                {minerales.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Fecha
              </label>
              <input
                type="datetime-local"
                required
                value={mineralForm.fecha}
                onChange={(e) =>
                  setMineralForm((f) => ({ ...f, fecha: e.target.value }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Cantidad (gramos)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="Ej: 250.5"
                value={mineralForm.cantidad_gramos}
                onChange={(e) =>
                  setMineralForm((f) => ({
                    ...f,
                    cantidad_gramos: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Observaciones (opcional)
              </label>
              <input
                type="text"
                maxLength={255}
                placeholder="Notas adicionales..."
                value={mineralForm.observaciones}
                onChange={(e) =>
                  setMineralForm((f) => ({
                    ...f,
                    observaciones: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-3">
              {mineralError && (
                <p className="text-sm text-red-600">{mineralError}</p>
              )}
              {mineralOk && (
                <p className="text-sm text-emerald-600">
                  Producción de mineral registrada correctamente.
                </p>
              )}
              <button
                type="submit"
                disabled={mineralMutation.isPending}
                className="ml-auto rounded-xl bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {mineralMutation.isPending ? "Registrando..." : "Registrar"}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
