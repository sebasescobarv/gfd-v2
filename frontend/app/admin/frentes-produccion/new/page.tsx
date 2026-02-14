"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { getMeApi } from "@/features/auth/me.api";

type FrenteProduccionCreate = {
  id_titular: number;
  id_titulo_minero: number;
  nombre: string;
  lat: number;
  lng: number;
  tipo_frente: string | null;
};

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

// OpenAPI: TituloMineroListOut (NO incluye id_titular)
type TituloMineroListOut = {
  id: number;
  placa_mina: string;
  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
};

// OpenAPI: TituloMineroOut (SÍ incluye id_titular)
type TituloMineroOut = {
  id: number;
  id_titular: number;
  placa_mina: string;
};

export default function Page() {
  const router = useRouter();

  const [authChecked, setAuthChecked] = React.useState(false);

  // Usuario elige solo el título; el titular se deriva automáticamente
  const [form, setForm] = React.useState<FrenteProduccionCreate>({
    id_titular: 0,
    id_titulo_minero: 0,
    nombre: "",
    lat: 0,
    lng: 0,
    tipo_frente: null,
  });

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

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

  function setField<K extends keyof FrenteProduccionCreate>(
    key: K,
    value: FrenteProduccionCreate[K]
  ) {
    setForm((p) => ({ ...p, [key]: value }));
  }

  const {
    data: titulos,
    isLoading: titulosLoading,
    error: titulosError,
  } = useQuery({
    queryKey: ["titulos-mineros", { include_inactive: false }],
    enabled: authChecked,
    queryFn: async () => {
      const token = getToken();
      return apiFetch<TituloMineroListOut[]>(
        "/titulos-mineros?include_inactive=false",
        {
          method: "GET",
          token: token ?? undefined,
        }
      );
    },
  });

  const { data: tituloDetalle, isFetching: tituloDetalleFetching } = useQuery({
    queryKey: ["titulo-minero", form.id_titulo_minero],
    enabled: authChecked && form.id_titulo_minero > 0,
    queryFn: async () => {
      const token = getToken();
      return apiFetch<TituloMineroOut>(`/titulos-mineros/${form.id_titulo_minero}`, {
        method: "GET",
        token: token ?? undefined,
      });
    },
  });

  React.useEffect(() => {
    if (!tituloDetalle) return;

    const idTitular = Number(tituloDetalle.id_titular);
    if (Number.isFinite(idTitular) && idTitular > 0) {
      setForm((p) => ({ ...p, id_titular: idTitular }));
    } else {
      setForm((p) => ({ ...p, id_titular: 0 }));
    }
  }, [tituloDetalle]);

  function validate(): string | null {
    if (!Number.isFinite(form.id_titulo_minero) || form.id_titulo_minero <= 0)
      return "Debes seleccionar un título minero.";
    if (!Number.isFinite(form.id_titular) || form.id_titular <= 0)
      return "No se pudo determinar el titular del título minero seleccionado.";
    if (form.nombre.trim().length < 2)
      return "Nombre debe tener mínimo 2 caracteres.";
    if (!Number.isFinite(form.lat) || form.lat < -90 || form.lat > 90)
      return "Lat debe estar entre -90 y 90.";
    if (!Number.isFinite(form.lng) || form.lng < -180 || form.lng > 180)
      return "Lng debe estar entre -180 y 180.";
    if (form.tipo_frente != null && form.tipo_frente.length > 50)
      return "Tipo de frente máximo 50 caracteres.";
    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const v = validate();
    if (v) {
      setErrorMsg(v);
      return;
    }

    setSubmitting(true);
    try {
      const token = getToken();

      const payload: FrenteProduccionCreate = {
        id_titular: form.id_titular,
        id_titulo_minero: form.id_titulo_minero,
        nombre: form.nombre.trim(),
        lat: form.lat,
        lng: form.lng,
        tipo_frente:
          form.tipo_frente && form.tipo_frente.trim() !== ""
            ? form.tipo_frente.trim()
            : null,
      };

      const created = await apiFetch<FrenteProduccionOut>("/frentes-produccion", {
        method: "POST",
        token: token ?? undefined,
        body: payload as any, // ✅ fix TS (apiFetch serializa JSON en runtime)
      });

      router.replace(`/admin/frentes-produccion/${created.id}`);
    } catch (err: any) {
      const detail =
        err?.data?.detail ||
        err?.detail ||
        (typeof err?.message === "string" ? err.message : null);

      setErrorMsg(detail ?? "No se pudo crear el frente.");
    } finally {
      setSubmitting(false);
    }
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

  return (
    <main className="p-6">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-neutral-900">
          Crear frente de producción
        </h1>
        <p className="text-sm text-neutral-600">Completa los datos requeridos.</p>
      </div>

      {errorMsg ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="rounded-xl border bg-white p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Título minero</label>
            <select
              value={form.id_titulo_minero ? String(form.id_titulo_minero) : ""}
              onChange={(e) => {
                const id = Number(e.target.value);
                setField("id_titulo_minero", Number.isFinite(id) ? id : 0);
                setField("id_titular", 0);
              }}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-emerald-500"
              required
              disabled={titulosLoading || !!titulosError}
            >
              <option value="">
                {titulosLoading
                  ? "Cargando títulos…"
                  : titulosError
                  ? "Error cargando títulos"
                  : "Selecciona un título"}
              </option>
              {(titulos ?? []).map((t) => (
                <option key={t.id} value={String(t.id)}>
                  #{t.id} — {t.placa_mina}
                  {t.departamento ? ` — ${t.departamento}` : ""}
                  {t.municipio ? ` / ${t.municipio}` : ""}
                </option>
              ))}
            </select>

            <div className="text-xs text-neutral-500">
              {form.id_titulo_minero > 0 ? (
                tituloDetalleFetching ? (
                  <span>Resolviendo titular…</span>
                ) : form.id_titular > 0 ? (
                  <span>
                    Titular asignado automáticamente:{" "}
                    <span className="font-medium text-neutral-900">
                      #{form.id_titular}
                    </span>
                  </span>
                ) : (
                  <span className="text-red-700">
                    No se pudo determinar el titular para este título.
                  </span>
                )
              ) : (
                <span>El titular se asigna automáticamente según el título.</span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-xs font-medium text-neutral-700">Nombre</label>
            <input
              value={form.nombre}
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
            <label className="text-xs font-medium text-neutral-700">
              Tipo de frente (opcional)
            </label>
            <input
              value={form.tipo_frente ?? ""}
              onChange={(e) => setField("tipo_frente", e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-emerald-500"
              placeholder="Ej: Cielo abierto"
              maxLength={50}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            disabled={submitting}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            disabled={
              submitting ||
              titulosLoading ||
              !!titulosError ||
              (form.id_titulo_minero > 0 &&
                (tituloDetalleFetching || form.id_titular <= 0))
            }
          >
            {submitting ? "Creando…" : "Crear"}
          </button>
        </div>
      </form>
    </main>
  );
}
