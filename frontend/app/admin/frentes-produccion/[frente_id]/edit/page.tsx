"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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

// OpenAPI: FrenteProduccionUpdate (todo opcional y nullable)
type FrenteProduccionUpdate = {
  nombre?: string | null;
  lat?: number | null;
  lng?: number | null;
  tipo_frente?: string | null;
};

export default function Page() {
  const router = useRouter();
  const params = useParams<{ frente_id: string }>();
  const queryClient = useQueryClient();

  const frenteId = Number(params?.frente_id);

  const [authChecked, setAuthChecked] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [form, setForm] = React.useState<Required<FrenteProduccionUpdate>>({
    nombre: "",
    lat: 0,
    lng: 0,
    tipo_frente: "",
  });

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

  const {
    data: frente,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["frentes-produccion", "detail", frenteId],
    enabled: authChecked && Number.isFinite(frenteId) && frenteId > 0,
    queryFn: async () => {
      const token = getToken();
      return apiFetch<FrenteProduccionOut>(`/frentes-produccion/${frenteId}`, {
        method: "GET",
        token: token ?? undefined,
      });
    },
  });

  // Inicializa el formulario desde el detalle
  React.useEffect(() => {
    if (!frente) return;
    setForm({
      nombre: frente.nombre ?? "",
      lat: Number(frente.lat ?? 0),
      lng: Number(frente.lng ?? 0),
      tipo_frente: frente.tipo_frente ?? "",
    });
  }, [frente]);

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((p) => ({ ...p, [key]: value }));
  }

  function validate(): string | null {
    if (!Number.isFinite(frenteId) || frenteId <= 0) return "ID de frente inválido.";
    if (String(form.nombre ?? "").trim().length < 2) return "Nombre debe tener mínimo 2 caracteres.";
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) return "Lat debe estar entre -90 y 90.";
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) return "Lng debe estar entre -180 y 180.";
    if (form.tipo_frente != null && String(form.tipo_frente).length > 50)
      return "Tipo de frente máximo 50 caracteres.";
    return null;
  }

  const updateMutation = useMutation({
    mutationFn: async () => {
      const token = getToken();

      // OpenAPI: update permite nulls; acá enviamos valores actuales (trim) y tipo_frente null si vacío
      const payload: FrenteProduccionUpdate = {
        nombre: String(form.nombre ?? "").trim(),
        lat: Number(form.lat),
        lng: Number(form.lng),
        tipo_frente:
          String(form.tipo_frente ?? "").trim() === ""
            ? null
            : String(form.tipo_frente ?? "").trim(),
      };

      return apiFetch<FrenteProduccionOut>(`/frentes-produccion/${frenteId}`, {
        method: "PUT",
        token: token ?? undefined,
        body: payload as any, // apiFetch serializa JSON; fix TS si body está tipado como BodyInit
      });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["frentes-produccion"] });
      router.replace(`/admin/frentes-produccion/${updated.id}`);
    },
    onError: (err: any) => {
      const detail =
        err?.data?.detail ||
        err?.detail ||
        (typeof err?.message === "string" ? err.message : null);

      setErrorMsg(detail ?? "No se pudo actualizar el frente.");
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: async () => {
      const token = getToken();
      return apiFetch<FrenteProduccionOut>(`/frentes-produccion/${frenteId}/deactivate`, {
        method: "PATCH",
        token: token ?? undefined,
      });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["frentes-produccion"] });
      router.replace(`/admin/frentes-produccion/${updated.id}`);
    },
    onError: (err: any) => {
      const detail =
        err?.data?.detail ||
        err?.detail ||
        (typeof err?.message === "string" ? err.message : null);

      setErrorMsg(detail ?? "No se pudo desactivar el frente.");
    },
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const v = validate();
    if (v) {
      setErrorMsg(v);
      return;
    }

    updateMutation.mutate();
  }

  if (!authChecked) {
    return (
      <main className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <p className="text-sm text-neutral-600">Cargando…</p>
        </div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <p className="text-sm text-neutral-600">Cargando frente…</p>
        </div>
      </main>
    );
  }

  if (error || !frente) {
    return (
      <main className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <p className="text-sm text-red-700">No se pudo cargar el frente.</p>
          <div className="mt-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            >
              Volver
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-neutral-900">Editar frente de producción</h1>
        <p className="text-sm text-neutral-600">
          Frente #{frente.id} — Título #{frente.id_titulo_minero} — Titular #{frente.id_titular}
        </p>
      </div>

      {errorMsg ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="rounded-xl border bg-white p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Nombre</label>
            <input
              value={form.nombre ?? ""}
              onChange={(e) => setField("nombre", e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-emerald-500"
              placeholder="Ej: Frente Norte"
              minLength={2}
              maxLength={100}
              required
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-neutral-700">Lat</label>
            <input
              value={String(form.lat)}
              onChange={(e) => setField("lat", Number(e.target.value))}
              inputMode="decimal"
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-emerald-500"
              placeholder="Ej: 4.67"
              required
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-neutral-700">Lng</label>
            <input
              value={String(form.lng)}
              onChange={(e) => setField("lng", Number(e.target.value))}
              inputMode="decimal"
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-emerald-500"
              placeholder="Ej: -74.05"
              required
            />
          </div>

          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Tipo de frente (opcional)</label>
            <input
              value={form.tipo_frente ?? ""}
              onChange={(e) => setField("tipo_frente", e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-emerald-500"
              placeholder="Ej: Cielo abierto"
              maxLength={50}
            />
          </div>

          <div className="md:col-span-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-700">
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              <div>
                <span className="text-neutral-500">Estado:</span>{" "}
                <span className="font-medium text-neutral-900">
                  {frente.is_active ? "Activo" : "Inactivo"}
                </span>
              </div>
              <div>
                <span className="text-neutral-500">Creado:</span>{" "}
                <span className="font-medium text-neutral-900">{frente.created_at}</span>
              </div>
              <div>
                <span className="text-neutral-500">Actualizado:</span>{" "}
                <span className="font-medium text-neutral-900">{frente.updated_at ?? "—"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center justify-center rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            disabled={updateMutation.isPending || deactivateMutation.isPending}
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={() => deactivateMutation.mutate()}
            className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            disabled={!frente.is_active || updateMutation.isPending || deactivateMutation.isPending}
            title={!frente.is_active ? "Este frente ya está inactivo" : "Desactivar frente"}
          >
            {deactivateMutation.isPending ? "Desactivando…" : "Desactivar"}
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            disabled={updateMutation.isPending || deactivateMutation.isPending}
          >
            {updateMutation.isPending ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
    </main>
  );
}
