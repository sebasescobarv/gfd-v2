"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type ProduccionOut = {
  id: number;

  id_operario: number;
  operario_nombre: string;

  id_titulo_minero: number;
  titulo_nombre: string;
  titulo_placa: string;

  id_frente_produccion: number;
  frente_nombre: string;

  id_turno: number;
  turno_nombre: string;

  id_mineral: number;
  mineral_nombre: string;

  fecha_produccion: string;
  cantidad_bruto: number;
  unidad_cantidad_bruto: string;
  cantidad_puro: number;
  unidad_cantidad_puro: string;
};

function formatFecha(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

export default function AdminProduccionPage() {
  const router = useRouter();

  const [token, setTokenState] = useState<string | null | undefined>(undefined);

  const [q, setQ] = useState("");

  useEffect(() => {
    setTokenState(getToken());
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    if (!token) router.replace("/login");
  }, [token, router]);

  const produccionQuery = useQuery({
    queryKey: ["produccion", "admin"],
    enabled: !!token,
    queryFn: async () =>
      apiFetch<ProduccionOut[]>("/produccion", { token: token! }),
  });

  const filteredProduccion = useMemo(() => {
    const list = produccionQuery.data ?? [];
    const query = q.trim().toLowerCase();

    if (!query) return list;

    return list.filter((p) => {
      return (
        p.operario_nombre.toLowerCase().includes(query) ||
        p.titulo_nombre.toLowerCase().includes(query) ||
        p.titulo_placa.toLowerCase().includes(query) ||
        p.frente_nombre.toLowerCase().includes(query) ||
        p.turno_nombre.toLowerCase().includes(query) ||
        p.mineral_nombre.toLowerCase().includes(query)
      );
    });
  }, [produccionQuery.data, q]);

  if (token === undefined) return null;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Producción
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Listado de toda la producción registrada en el sistema
          </p>
        </div>

        <Link
          href="/dashboard"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm hover:bg-neutral-50"
        >
          Volver
        </Link>
      </div>

      {/* BUSCADOR */}
      <div className="mb-4 rounded-xl border border-neutral-200 bg-white p-4">
        <label className="block text-xs font-medium text-neutral-600">
          Buscar
        </label>

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Operario, título, placa, frente, turno, mineral..."
          className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        />
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        {produccionQuery.isLoading ? (
          <div className="p-4 text-sm text-neutral-600">
            Cargando producción...
          </div>
        ) : produccionQuery.isError ? (
          <div className="p-4 text-sm text-red-600">
            No se pudo cargar la producción.
          </div>
        ) : filteredProduccion.length === 0 ? (
          <div className="p-4 text-sm text-neutral-600">
            No hay producción registrada.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-left">
                  <th className="px-4 py-3 font-medium text-neutral-700">ID</th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Fecha
                  </th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Operario
                  </th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Título
                  </th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Frente
                  </th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Turno
                  </th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Mineral
                  </th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Bruto
                  </th>
                  <th className="px-4 py-3 font-medium text-neutral-700">
                    Puro
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredProduccion.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-neutral-100 last:border-0"
                  >
                    <td className="px-4 py-3 text-neutral-800">#{item.id}</td>

                    <td className="px-4 py-3 text-neutral-800">
                      {formatFecha(item.fecha_produccion)}
                    </td>

                    <td className="px-4 py-3 text-neutral-800">
                      {item.operario_nombre}
                    </td>

                    <td className="px-4 py-3 text-neutral-800">
                      {item.titulo_nombre} ({item.titulo_placa})
                    </td>

                    <td className="px-4 py-3 text-neutral-800">
                      {item.frente_nombre}
                    </td>

                    <td className="px-4 py-3 text-neutral-800">
                      {item.turno_nombre}
                    </td>

                    <td className="px-4 py-3 text-neutral-800">
                      {item.mineral_nombre}
                    </td>

                    <td className="px-4 py-3 text-neutral-800">
                      {item.cantidad_bruto} {item.unidad_cantidad_bruto}
                    </td>

                    <td className="px-4 py-3 text-neutral-800">
                      {item.cantidad_puro} {item.unidad_cantidad_puro}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}