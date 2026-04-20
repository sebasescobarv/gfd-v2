"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { getMeApi, type MeResponse } from "@/features/auth/me.api";

type OperarioMe = {
  id_usuario: number;
  telefono: string | null;
  tipo_direccion: string | null;
  direccion: string | null;
  id_titulo_minero: number | null;
  placa_titulo_minero: string | null;
  nombre_proyecto_minero: string | null;
  is_active: boolean | null;
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-neutral-900">{value ?? "—"}</dd>
    </div>
  );
}

export default function OperarioPerfilPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [perfil, setPerfil] = useState<OperarioMe | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setToken(getToken());
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    if (!token) {
      router.replace("/login");
      return;
    }

    let mounted = true;

    Promise.all([
      getMeApi(),
      apiFetch<OperarioMe>("/operarios/me", { token }),
    ])
      .then(([meData, perfilData]) => {
        if (!mounted) return;
        setMe(meData);
        setPerfil(perfilData);
      })
      .catch((err: Error) => {
        if (mounted) setError(err.message);
      });

    return () => {
      mounted = false;
    };
  }, [token, router]);

  if (token === undefined) return null;

  const fullName = me
    ? [me.nombre1, me.nombre2, me.apellido1, me.apellido2]
        .filter(Boolean)
        .join(" ")
    : null;

  const tituloLabel =
    perfil?.placa_titulo_minero && perfil?.nombre_proyecto_minero
      ? `${perfil.placa_titulo_minero} — ${perfil.nombre_proyecto_minero}`
      : perfil?.placa_titulo_minero ?? null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Mi perfil</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Información de tu cuenta y asignación minera.
          </p>
        </div>
        <Link
          href="/operarios/produccion"
          className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600"
        >
          Registrar producción
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!me && !error && (
        <p className="text-sm text-neutral-500">Cargando...</p>
      )}

      {me && perfil && (
        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
          {/* Estado badge */}
          <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
            <span className="text-sm font-semibold text-neutral-700">
              {fullName}
            </span>
            <span
              className={[
                "rounded-full px-3 py-1 text-xs font-semibold",
                perfil.is_active
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-neutral-100 text-neutral-500",
              ].join(" ")}
            >
              {perfil.is_active ? "Activo" : "Inactivo"}
            </span>
          </div>

          <dl className="grid grid-cols-1 gap-6 px-6 py-6 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Nombre completo" value={fullName} />
            <Field label="Correo electrónico" value={me.email} />
            <Field
              label="Tipo de documento"
              value={me.tipo_documento}
            />
            <Field label="Número de documento" value={me.numero_documento} />
            <Field label="Teléfono" value={perfil.telefono} />
            <Field
              label="Tipo de dirección"
              value={perfil.tipo_direccion}
            />
            <Field label="Dirección" value={perfil.direccion} />
            <Field
              label="Título minero asignado"
              value={tituloLabel}
            />
          </dl>
        </div>
      )}
    </div>
  );
}
