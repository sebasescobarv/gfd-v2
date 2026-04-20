"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, type ApiError } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import type { User, UserRole } from "@/features/users/api";

function isApiError(error: unknown): error is ApiError {
  return typeof error === "object" && error !== null && "kind" in error;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3">
      <div className="text-xs font-medium text-neutral-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-neutral-900">
        {value !== null && value !== undefined && value !== "" ? value : "—"}
      </div>
    </div>
  );
}

function BoolField({ label, value }: { label: string; value: boolean }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3">
      <div className="text-xs font-medium text-neutral-500">{label}</div>
      <div className="mt-1">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
            value
              ? "bg-emerald-100 text-emerald-800"
              : "bg-neutral-100 text-neutral-600"
          }`}
        >
          {value ? "Activo" : "Inactivo"}
        </span>
      </div>
    </div>
  );
}

const ROL_BADGE: Record<UserRole, string> = {
  admin_gfd: "bg-violet-100 text-violet-800",
  titular: "bg-sky-100 text-sky-800",
  operario: "bg-amber-100 text-amber-800",
};

const DOC_LABELS: Record<string, string> = {
  cedula: "Cédula de ciudadanía",
  tarjeta_de_identidad: "Tarjeta de identidad",
  cedula_de_extranjeria: "Cédula de extranjería",
  pasaporte: "Pasaporte",
  nit: "NIT",
};

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = Number(params?.id);
  const token = getToken() ?? undefined;

  const query = useQuery({
    enabled: Number.isFinite(userId),
    queryKey: ["user", { id: userId }],
    queryFn: () => apiFetch<User>(`/users/${userId}`, { token }),
  });

  const error = isApiError(query.error) ? query.error : null;
  const u = query.data;

  const fullName = u
    ? [u.nombre1, u.nombre2, u.apellido1, u.apellido2]
        .filter(Boolean)
        .join(" ")
    : "";

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Detalle de usuario
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Información de solo lectura del usuario seleccionado.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/users"
            className="rounded-lg px-3 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
          >
            Volver
          </Link>
          {Number.isFinite(userId) && (
            <Link
              href={`/admin/users/${userId}/edit`}
              className="rounded-lg px-3 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Editar
            </Link>
          )}
        </div>
      </div>

      {query.isLoading && (
        <p className="text-sm text-neutral-600">Cargando…</p>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">
            Error cargando usuario
          </p>
          <p className="mt-1 text-sm text-red-700">
            {error.kind === "Network"
              ? error.message
              : `Error HTTP ${error.status}`}
          </p>
        </div>
      )}

      {u && (
        <>
          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">
              Identificación
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="ID" value={u.id} />
              <Field label="Nombre completo" value={fullName} />
              <Field label="Email" value={u.email} />
              <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3">
                <div className="text-xs font-medium text-neutral-500">Rol</div>
                <div className="mt-1">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${ROL_BADGE[u.rol]}`}
                  >
                    {u.rol}
                  </span>
                </div>
              </div>
              <BoolField label="Estado" value={u.is_active} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">
              Documento
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field
                label="Tipo de documento"
                value={DOC_LABELS[u.tipo_documento] ?? u.tipo_documento}
              />
              <Field label="Número de documento" value={u.numero_documento} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">
              Auditoría
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field
                label="Fecha de creación"
                value={new Date(u.created_at).toLocaleString("es-CO")}
              />
              <Field
                label="Última actualización"
                value={
                  u.updated_at
                    ? new Date(u.updated_at).toLocaleString("es-CO")
                    : null
                }
              />
            </div>
          </section>
        </>
      )}
    </main>
  );
}
