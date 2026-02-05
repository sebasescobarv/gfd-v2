"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type OperarioOut = {
  id_usuario: number;
  id_titular: number;
  id_titulo_principal: number;
  telefono?: string | null;
};

export default function AdminOperariosPage() {
  const router = useRouter();
  const token = useMemo(() => getToken(), []);

  const operariosQuery = useQuery({
    queryKey: ["operarios", "admin"],
    enabled: !!token,
    queryFn: async () =>
      apiFetch<OperarioOut[]>("/operarios", { token: token! }),
  });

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
                  ID Usuario
                </th>
                <th className="px-4 py-3 font-medium text-neutral-700">
                  ID Titular
                </th>
                <th className="px-4 py-3 font-medium text-neutral-700">
                  ID Título Minero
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
                    {op.id_usuario}
                  </td>
                  <td className="px-4 py-3 text-neutral-800">
                    {op.id_titular}
                  </td>
                  <td className="px-4 py-3 text-neutral-800">
                    {op.id_titulo_principal}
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
