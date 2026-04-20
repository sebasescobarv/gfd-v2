"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type OperarioOut = {
  id_usuario: number;
  id_titular: number;
  nombre?: string | null;
  nombre_titular?: string | null;
  id_titulo_minero?: number | null;
  placa_titulo_minero?: string | null;
  nombre_proyecto_minero?: string | null;
  telefono?: string | null;
};

export default function OperariosContent() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setToken(getToken());
    setMounted(true);
  }, []);

  const operariosQuery = useQuery({
    queryKey: ["operarios", "admin"],
    enabled: mounted && !!token,
    queryFn: async () =>
      apiFetch<OperarioOut[]>("/operarios", { token: token! }),
  });

  if (!mounted) return null;

  if (!token) {
    router.replace("/login");
    return null;
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Operarios
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Listado de operarios registrados en el sistema
          </p>
        </div>

        <Link
          href="/admin/operarios/new"
          className="rounded-xl bg-green-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-800"
        >
          Crear operario
        </Link>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        {operariosQuery.isLoading ? (
          <div className="p-4 text-sm text-neutral-600">
            Cargando operarios...
          </div>
        ) : operariosQuery.isError ? (
          <div className="p-4 text-sm text-red-600">
            No se pudieron cargar los operarios.
          </div>
        ) : operariosQuery.data?.length === 0 ? (
          <div className="p-4 text-sm text-neutral-600">
            No hay operarios registrados.
          </div>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-left">
                <th className="px-4 py-3 font-medium text-neutral-700">
                  Operario
                </th>
                <th className="px-4 py-3 font-medium text-neutral-700">
                  Titular
                </th>
                <th className="px-4 py-3 font-medium text-neutral-700">
                  Título Minero
                </th>
                <th className="px-4 py-3 font-medium text-neutral-700">
                  Teléfono
                </th>
              </tr>
            </thead>
            <tbody>
              {operariosQuery.data!.map((op) => (
                <tr
                  key={op.id_usuario}
                  className="border-b border-neutral-100 last:border-0"
                >
                  <td className="px-4 py-3 text-neutral-800">
                    {op.nombre ?? `#${op.id_usuario}`}
                  </td>
                  <td className="px-4 py-3 text-neutral-800">
                    {op.nombre_titular ?? `#${op.id_titular}`}
                  </td>
                  <td className="px-4 py-3 text-neutral-800">
                    {op.placa_titulo_minero
                      ? op.nombre_proyecto_minero
                        ? `${op.placa_titulo_minero} — ${op.nombre_proyecto_minero}`
                        : op.placa_titulo_minero
                      : op.id_titulo_minero
                      ? `#${op.id_titulo_minero}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-neutral-800">
                    {op.telefono ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
