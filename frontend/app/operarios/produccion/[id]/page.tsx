"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export default function OperariosProduccionDetailPage() {
  const params = useParams();
  const id = params?.id;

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
          Producción registrada
        </h1>

        <p className="mt-1 text-sm text-neutral-600">
          El registro de producción fue creado correctamente.
        </p>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-6 max-w-2xl">
        <p className="text-sm text-neutral-700">
          ID de producción:
        </p>

        <p className="mt-2 text-lg font-semibold text-neutral-900">
          #{id}
        </p>

        <div className="mt-6">
          <Link
            href="/operarios/produccion/new"
            className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Registrar otra producción
          </Link>
        </div>
      </div>
    </main>
  );
}
