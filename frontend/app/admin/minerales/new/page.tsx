"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

type MineralCreateIn = {
  nombre: string;
  precio_referencia: string | null; // lo enviamos como string para Decimal
  unidad_referencia: string | null;
  uso_descripcion: string | null;
};

export default function AdminMineralCreatePage() {
  const router = useRouter();
  const token = getToken() ?? undefined;

  const [nombre, setNombre] = React.useState("");
  const [precioReferencia, setPrecioReferencia] = React.useState<string>("");
  const [unidadReferencia, setUnidadReferencia] = React.useState<string>("");
  const [usoDescripcion, setUsoDescripcion] = React.useState<string>("");

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload: MineralCreateIn = {
      nombre: nombre.trim(),
      precio_referencia:
        precioReferencia.trim().length === 0 ? null : precioReferencia.trim(),
      unidad_referencia:
        unidadReferencia.trim().length === 0 ? null : unidadReferencia.trim(),
      uso_descripcion:
        usoDescripcion.trim().length === 0 ? null : usoDescripcion.trim(),
    };

    setIsSubmitting(true);
    try {
      const created = await apiFetch<{ id: number }>(`/minerales`, {
        token,
        method: "POST",
        body: payload,
      });

      router.replace(`/admin/minerales/${created.id}`);
      router.refresh();
    } catch (err) {
      setError(isApiError(err) ? err : null);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Crear mineral
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Crea un mineral para el catálogo.
          </p>
        </div>

        <Link
          href="/admin/minerales"
          className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
        >
          Volver al listado
        </Link>
      </div>

      <div className="mt-6">
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Error creando mineral
            </p>
            <p className="mt-1 text-sm text-red-700">
              {error.kind === "Network"
                ? error.message
                : error.kind === "Validation"
                ? "Error de validación al enviar los datos."
                : `Error HTTP ${error.status}`}
            </p>
          </div>
        )}

        <form
          onSubmit={onSubmit}
          className="rounded-xl border border-neutral-200 bg-white p-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-neutral-600">
                Nombre
              </label>
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Oro, Carbón, Cobre..."
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                minLength={2}
                maxLength={50}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600">
                Precio referencia (opcional)
              </label>
              <input
                value={precioReferencia}
                onChange={(e) => setPrecioReferencia(e.target.value)}
                placeholder="Ej: 1234.56"
                inputMode="decimal"
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600">
                Unidad referencia (opcional)
              </label>
              <input
                value={unidadReferencia}
                onChange={(e) => setUnidadReferencia(e.target.value)}
                placeholder="Ej: kg, g, ton..."
                maxLength={20}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-neutral-600">
                Uso / descripción (opcional)
              </label>
              <textarea
                value={usoDescripcion}
                onChange={(e) => setUsoDescripcion(e.target.value)}
                placeholder="Descripción corta (máx 255)..."
                maxLength={255}
                rows={4}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <Link
              href="/admin/minerales"
              className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
            >
              Cancelar
            </Link>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSubmitting ? "Creando..." : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
