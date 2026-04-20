"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type OperarioOut = {
  id_usuario: number;
  id_titular: number;
  id_titulo_minero: number;
  telefono: string | null;
  tipo_direccion: string | null;
  direccion: string | null;
};

type Titulo = { id: number; placa_mina: string; };

export default function EditOperarioPage() {
  const params = useParams<{ idUsuario: string }>();
  const idUsuario = Number(params?.idUsuario ?? "");
  const router = useRouter();
  const token = getToken() ?? undefined;
  const [error, setError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    id_titulo_minero: "",
    telefono: "",
    tipo_direccion: "",
    direccion: "",
  });

  const operarioQuery = useQuery({
    queryKey: ["operario-detail", { idUsuario }],
    enabled: idUsuario > 0,
    queryFn: async () => apiFetch<OperarioOut>(`/operarios/mine/${idUsuario}`, { token }),
  });

  const titulosQuery = useQuery({
    queryKey: ["titulos-mine"],
    queryFn: async () => apiFetch<Titulo[]>("/titulos-mineros", { token }),
  });

  React.useEffect(() => {
    if (!operarioQuery.data) return;
    const d = operarioQuery.data;
    setForm((f) => ({
      ...f,
      id_titulo_minero: String(d.id_titulo_minero ?? ""),
      telefono: d.telefono ?? "",
      tipo_direccion: d.tipo_direccion ?? "",
      direccion: d.direccion ?? "",
    }));
  }, [operarioQuery.data]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      return apiFetch(`/operarios/mine/${idUsuario}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          id_titulo_minero: Number(form.id_titulo_minero),
          telefono: form.telefono || null,
          tipo_direccion: form.tipo_direccion || null,
          direccion: form.direccion || null,
        }),
      });
    },
    onSuccess: () => { router.push(`/dashboard/operarios/${idUsuario}`); },
    onError: (err: any) => { setError(err?.message ?? "Error al actualizar operario."); },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    updateMutation.mutate();
  }

  if (operarioQuery.isLoading) return <main className="p-6"><p className="text-sm text-neutral-600">Cargando…</p></main>;

  return (
    <main className="p-6 max-w-2xl">
      <div className="flex justify-between items-start mb-6">
        <h1 className="text-2xl font-semibold">Editar operario</h1>
        <Link href={`/dashboard/operarios/${idUsuario}`} className="border px-3 py-2 rounded-lg text-sm">Volver</Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Título minero *</label>
          <select
            value={form.id_titulo_minero}
            onChange={(e) => setForm((f) => ({ ...f, id_titulo_minero: e.target.value }))}
            className="w-full border rounded-lg px-3 py-2"
            required
          >
            <option value="">Seleccionar título</option>
            {titulosQuery.data?.map((t) => <option key={t.id} value={t.id}>{t.placa_mina}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Teléfono</label>
          <input value={form.telefono} onChange={(e) => setForm((f) => ({ ...f, telefono: e.target.value }))} className="w-full border rounded-lg px-3 py-2" placeholder="Teléfono" />
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Tipo dirección</label>
          <input value={form.tipo_direccion} onChange={(e) => setForm((f) => ({ ...f, tipo_direccion: e.target.value }))} className="w-full border rounded-lg px-3 py-2" placeholder="Ej: Urbana" />
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Dirección</label>
          <input value={form.direccion} onChange={(e) => setForm((f) => ({ ...f, direccion: e.target.value }))} className="w-full border rounded-lg px-3 py-2" placeholder="Dirección completa" />
        </div>

        <button type="submit" disabled={updateMutation.isPending} className="bg-emerald-600 text-white px-4 py-2 rounded-lg disabled:opacity-60">
          {updateMutation.isPending ? "Guardando…" : "Guardar cambios"}
        </button>
      </form>
    </main>
  );
}
