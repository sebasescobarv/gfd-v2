"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

// ── Types ─────────────────────────────────────────────────────────────────────

type ProduccionCrudaRow = {
  id: number;
  operario_nombre: string;
  titulo_nombre: string;
  titulo_placa: string;
  fecha: string;
  cantidad_toneladas: number;
};

type ProduccionMineralRow = {
  id: number;
  operario_nombre: string;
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

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DashboardProduccionPage() {
  const router = useRouter();
  const [token, setTokenState] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setTokenState(getToken());
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    if (!token) router.replace("/login");
  }, [token, router]);

  const crudaQ = useQuery({
    queryKey: ["produccion-cruda", "titular"],
    enabled: !!token,
    queryFn: () =>
      apiFetch<ProduccionCrudaRow[]>("/produccion/cruda", { token: token! }),
  });

  const mineralQ = useQuery({
    queryKey: ["produccion-mineral", "titular"],
    enabled: !!token,
    queryFn: () =>
      apiFetch<ProduccionMineralRow[]>("/produccion/mineral", { token: token! }),
  });

  if (token === undefined) return null;

  return (
    <div className="p-6 space-y-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Producción</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Producciones registradas en tus títulos mineros
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm hover:bg-neutral-50"
        >
          Volver
        </Link>
      </div>

      {/* ── Sección A — Producción cruda ─────────────────────────────────── */}
      <section className="space-y-3">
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

        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm overflow-x-auto">
          {crudaQ.isLoading ? (
            <p className="p-4 text-sm text-neutral-500">Cargando...</p>
          ) : crudaQ.isError ? (
            <p className="p-4 text-sm text-red-600">
              No se pudo cargar la producción cruda.
            </p>
          ) : (crudaQ.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-neutral-500">
              No hay registros de producción cruda.
            </p>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-left">
                  <th className="px-4 py-3 font-medium text-neutral-700">Fecha</th>
                  <th className="px-4 py-3 font-medium text-neutral-700">Operario</th>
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
                      {row.operario_nombre}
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
      </section>

      {/* ── Sección B — Producción de mineral de interés ─────────────────── */}
      <section className="space-y-3">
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

        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm overflow-x-auto">
          {mineralQ.isLoading ? (
            <p className="p-4 text-sm text-neutral-500">Cargando...</p>
          ) : mineralQ.isError ? (
            <p className="p-4 text-sm text-red-600">
              No se pudo cargar la producción de mineral.
            </p>
          ) : (mineralQ.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-neutral-500">
              No hay registros de producción de mineral.
            </p>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-left">
                  <th className="px-4 py-3 font-medium text-neutral-700">Fecha</th>
                  <th className="px-4 py-3 font-medium text-neutral-700">Operario</th>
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
                      {row.operario_nombre}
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
      </section>
    </div>
  );
}
