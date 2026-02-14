"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

type MineralOut = {
  id: number;
  nombre: string;
  precio_referencia: string | null;
  unidad_referencia: string | null;
  uso_descripcion: string | null;
  is_active: boolean;
};

type MineralUpdateIn = {
  nombre?: string | null;
  precio_referencia?: string | number | null;
  unidad_referencia?: string | null;
  uso_descripcion?: string | null;
  is_active?: boolean | null;
};

export default function AdminMineralEditPage() {
  const router = useRouter();
  const params = useParams<{ mineral_id: string }>();
  const rawId = params?.mineral_id;
  const mineralId = typeof rawId === "string" ? Number(rawId) : NaN;

  const token = getToken() ?? undefined;

  const query = useQuery({
    enabled: Number.isFinite(mineralId),
    queryKey: ["mineral", { id: mineralId }, "edit"],
    queryFn: async () => {
      return apiFetch<MineralOut>(`/minerales/${mineralId}`, { token });
    },
  });

  const [nombre, setNombre] = React.useState("");
  const [precioReferencia, setPrecioReferencia] = React.useState<string>("");
  const [unidadReferencia, setUnidadReferencia] = React.useState<string>("");
  const [usoDescripcion, setUsoDescripcion] = React.useState<string>("");
  const [isActive, setIsActive] = React.useState<boolean>(true);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isDeactivating, setIsDeactivating] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);

  // Hidratar form cuando llega data
  React.useEffect(() => {
    if (!query.data) return;
    setNombre(query.data.nombre ?? "");
    setPrecioReferencia(query.data.precio_referencia ?? "");
    setUnidadReferencia(query.data.unidad_referencia ?? "");
    setUsoDescripcion(query.data.uso_descripcion ?? "");
    setIsActive(Boolean(query.data.is_active));
  }, [query.data]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!Number.isFinite(mineralId)) return;

    const payload: MineralUpdateIn = {
      nombre: nombre.trim().length === 0 ? null : nombre.trim(),
      precio_referencia:
        precioReferencia.trim().length === 0 ? null : precioReferencia.trim(),
      unidad_referencia:
        unidadReferencia.trim().length === 0 ? null : unidadReferencia.trim(),
      uso_descripcion:
        usoDescripcion.trim().length === 0 ? null : usoDescripcion.trim(),
      // is_active lo dejamos editable vía switch para reactivar si backend lo permite.
      // (Tu backend soporta is_active en MineralUpdate)
      is_active: isActive,
    };

    setIsSubmitting(true);
    try {
      await apiFetch<MineralOut>(`/minerales/${mineralId}`, {
        token,
        method: "PUT",
        body: payload,
      });

      router.replace(`/admin/minerales/${mineralId}`);
      router.refresh();
    } catch (err) {
      setError(isApiError(err) ? err : null);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onDeactivate() {
    setError(null);

    if (!Number.isFinite(mineralId)) return;

    const ok = window.confirm("¿Seguro que deseas desactivar este mineral?");
    if (!ok) return;

    setIsDeactivating(true);
    try {
      await apiFetch<MineralOut>(`/minerales/${mineralId}/deactivate`, {
        token,
        method: "PATCH",
      });

      router.replace(`/admin/minerales/${mineralId}`);
      router.refresh();
    } catch (err) {
      setError(isApiError(err) ? err : null);
    } finally {
      setIsDeactivating(false);
    }
  }

  const apiError = isApiError(query.error) ? query.error : null;

  return (
    <main className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Editar mineral
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Actualiza los datos del mineral.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={Number.isFinite(mineralId) ? `/admin/minerales/${mineralId}` : "/admin/minerales"}
            className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
          >
            Volver
          </Link>

          <button
            type="button"
            onClick={onDeactivate}
            disabled={!Number.isFinite(mineralId) || isDeactivating}
            className="rounded-lg px-3 py-2 text-sm font-medium border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            {isDeactivating ? "Desactivando..." : "Desactivar"}
          </button>
        </div>
      </div>

      <div className="mt-6">
        {!Number.isFinite(mineralId) && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">ID inválido</p>
            <p className="mt-1 text-sm text-red-700">
              La ruta no contiene un identificador numérico válido.
            </p>
          </div>
        )}

        {Number.isFinite(mineralId) && query.isLoading && (
          <p className="text-sm text-neutral-600">Cargando datos...</p>
        )}

        {(apiError || error) && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">Ocurrió un error</p>
            <p className="mt-1 text-sm text-red-700">
              {(() => {
                const e = (error ?? apiError) as ApiError;
                if (e.kind === "Network") return e.message;
                if (e.kind === "Validation") return "Error de validación.";
                if (e.kind === "Server") return `Error HTTP ${e.status}`;
                if (e.kind === "Unauthorized") return "No autorizado (401).";
                if (e.kind === "Forbidden") return "Prohibido (403).";
                return "Error desconocido.";
              })()}
            </p>
          </div>
        )}

        {query.data && !apiError && (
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

              <div className="md:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-emerald-600"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Activo
                </label>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Link
                href={`/admin/minerales/${mineralId}`}
                className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
              >
                Cancelar
              </Link>

              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isSubmitting ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
