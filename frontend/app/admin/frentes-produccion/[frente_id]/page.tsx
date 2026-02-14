"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { getMeApi } from "@/features/auth/me.api";

type FrenteProduccionOut = {
  id: number;
  id_usuario_creador: number;
  id_titular: number;
  id_titulo_minero: number;
  nombre: string;
  lat: number;
  lng: number;
  tipo_frente: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-3">
      <div className="text-xs font-medium text-neutral-600">{label}</div>
      <div className="mt-1 text-sm text-neutral-900">{value}</div>
    </div>
  );
}

export default function Page() {
  const router = useRouter();
  const params = useParams<{ frente_id: string }>();
  const frenteId = Number(params.frente_id);

  const [authChecked, setAuthChecked] = React.useState(false);

  // Guard: solo admin_gfd
  React.useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let mounted = true;

    (async () => {
      try {
        const me = await getMeApi();
        if (!mounted) return;

        if (me?.rol !== "admin_gfd") {
          router.replace("/unauthorized");
          return;
        }

        setAuthChecked(true);
      } catch {
        return;
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["frente-produccion", frenteId],
    enabled: authChecked && Number.isFinite(frenteId),
    queryFn: async () => {
      const token = getToken();
      return apiFetch<FrenteProduccionOut>(`/frentes-produccion/${frenteId}`, {
        method: "GET",
        token: token ?? undefined,
      });
    },
  });

  if (!authChecked) {
    return (
      <main className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <p className="text-sm text-neutral-600">Cargando…</p>
        </div>
      </main>
    );
  }

  if (!Number.isFinite(frenteId)) {
    return (
      <main className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <p className="text-sm text-neutral-600">ID inválido.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">
            Frente de producción #{frenteId}
          </h1>
          <p className="text-sm text-neutral-600">Detalle del frente.</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            disabled={isFetching}
          >
            {isFetching ? "Actualizando…" : "Actualizar"}
          </button>

          <Link
            href={`/admin/frentes-produccion/${frenteId}/edit`}
            className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Editar
          </Link>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Error cargando el frente.
        </div>
      ) : null}

      <div className="rounded-xl border bg-white p-4">
        {isLoading || !data ? (
          <div className="py-10 text-center text-sm text-neutral-600">Cargando…</div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field label="ID" value={data.id} />
            <Field label="Nombre" value={data.nombre} />
            <Field label="ID título minero" value={data.id_titulo_minero} />
            <Field label="ID titular" value={data.id_titular} />
            <Field label="ID usuario creador" value={data.id_usuario_creador} />
            <Field label="Lat" value={data.lat} />
            <Field label="Lng" value={data.lng} />
            <Field label="Tipo de frente" value={data.tipo_frente ?? "—"} />
            <Field label="Activo" value={data.is_active ? "Sí" : "No"} />
            <Field label="Creado" value={data.created_at} />
            <Field label="Actualizado" value={data.updated_at ?? "—"} />
          </div>
        )}
      </div>
    </main>
  );
}
