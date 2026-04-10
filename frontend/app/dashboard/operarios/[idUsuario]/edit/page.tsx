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
  id_titulo_principal: number;
  telefono: string | null;
  tipo_direccion: string | null;
  direccion: string | null;
};

type Titulo = { id: number; placa_mina: string; };
type Frente = { id: number; id_titulo_minero: number; nombre: string; };
type OperarioFrente = { id_frente_produccion: number; };

export default function EditOperarioPage() {
  const params = useParams<{ idUsuario: string }>();
  const idUsuario = Number(params?.idUsuario ?? "");
  const router = useRouter();
  const token = getToken() ?? undefined;
  const [error, setError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    id_titulo_principal: "",
    ids_frentes: [] as number[],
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

  const frentesQuery = useQuery({
    queryKey: ["frentes-mine", form.id_titulo_principal],
    enabled: !!form.id_titulo_principal,
    queryFn: async () =>
      apiFetch<Frente[]>(`/frentes-produccion/mine?id_titulo_minero=${form.id_titulo_principal}`, { token }),
  });

  const frentesOperarioQuery = useQuery({
    queryKey: ["frentes-operario", idUsuario],
    enabled: idUsuario > 0,
    queryFn: async () => apiFetch<OperarioFrente[]>(`/operarios/mine/${idUsuario}/frentes`, { token }),
  });

  React.useEffect(() => {
    if (!operarioQuery.data) return;
    const d = operarioQuery.data;
    setForm((f) => ({
      ...f,
      id_titulo_principal: String(d.id_titulo_principal ?? ""),
      telefono: d.telefono ?? "",
      tipo_direccion: d.tipo_direccion ?? "",
      direccion: d.direccion ?? "",
    }));
  }, [operarioQuery.data]);

  React.useEffect(() => {
    if (!frentesOperarioQuery.data) return;
    setForm((f) => ({
      ...f,
      ids_frentes: frentesOperarioQuery.data!.map((f) => f.id_frente_produccion),
    }));
  }, [frentesOperarioQuery.data]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      return apiFetch(`/operarios/mine/${idUsuario}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          id_titulo_principal: Number(form.id_titulo_principal),
          ids_frentes: form.ids_frentes,
          telefono: form.telefono || null,
          tipo_direccion: form.tipo_direccion || null,
          direccion: form.direccion || null,
        }),
      });
    },
    onSuccess: () => { router.push(`/dashboard/operarios/${idUsuario}`); },
    onError: (err: any) => { setError(err?.message ?? "Error al actualizar operario."); },
  });

  function toggleFrente(id: number) {
    setForm((f) => {
      const exists = f.ids_frentes.includes(id);
      return { ...f, ids_frentes: exists ? f.ids_frentes.filter((x) => x !== id) : [...f.ids_frentes, id] };
    });
  }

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
          <label className="block text-sm font-medium text-neutral-700 mb-1">Título minero principal *</label>
          <select value={form.id_titulo_principal} onChange={(e) => setForm((f) => ({ ...f, id_titulo_principal: e.target.value, ids_frentes: [] }))} className="w-full border rounded-lg px-3 py-2" required>
            <option value="">Seleccionar título</option>
            {titulosQuery.data?.map((t) => <option key={t.id} value={t.id}>{t.placa_mina}</option>)}
          </select>
        </div>

        {frentesQuery.data && frentesQuery.data.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Frente asignado *</label>
            {frentesQuery.data.map((f) => (
              <label key={f.id} className="flex gap-2 text-sm items-center mb-1">
                <input type="checkbox" checked={form.ids_frentes.includes(f.id)} onChange={() => toggleFrente(f.id)} />
                {f.nombre}
              </label>
            ))}
          </div>
        )}

        {frentesQuery.data && frentesQuery.data.length === 0 && (
          <p className="text-sm text-amber-600">No hay frentes disponibles para este título.</p>
        )}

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
