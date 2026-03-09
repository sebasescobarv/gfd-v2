"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

type Titulo = {
  id: number;
  placa_mina: string;
};

type Frente = {
  id: number;
  id_titulo_minero: number;
  nombre: string;
};

export default function CreateOperarioPage() {
  const router = useRouter();
  const token = getToken() ?? undefined;

  const [form, setForm] = React.useState({
    nombre1: "",
    nombre2: "",
    apellido1: "",
    apellido2: "",
    tipo_documento: "CC",
    numero_documento: "",
    email: "",
    password: "",
    id_titulo_principal: "",
    ids_frentes: [] as number[],
    telefono: "",
    tipo_direccion: "",
    direccion: "",
  });

  const titulosQuery = useQuery({
    queryKey: ["titulos-mine"],
    queryFn: async () =>
      apiFetch<Titulo[]>("/titulos-mineros", { token }),
  });

  const frentesQuery = useQuery({
    queryKey: ["frentes-mine", form.id_titulo_principal],
    enabled: !!form.id_titulo_principal,
    queryFn: async () =>
      apiFetch<Frente[]>(
        `/frentes-produccion/mine?id_titulo_minero=${form.id_titulo_principal}`,
        { token }
      ),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      return apiFetch("/operarios/mine", {
        method: "POST",
        token,
        body: JSON.stringify({
          ...form,
          id_titulo_principal: Number(form.id_titulo_principal),
        }),
      });
    },
    onSuccess: () => {
      router.push("/dashboard/operarios");
    },
  });

  function updateField(name: string, value: string) {
    setForm((f) => ({ ...f, [name]: value }));
  }

  function toggleFrente(id: number) {
    setForm((f) => {
      const exists = f.ids_frentes.includes(id);
      return {
        ...f,
        ids_frentes: exists
          ? f.ids_frentes.filter((x) => x !== id)
          : [...f.ids_frentes, id],
      };
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    createMutation.mutate();
  }

  return (
    <main className="p-6 max-w-2xl">
      <div className="flex justify-between items-start">
        <h1 className="text-2xl font-semibold">Crear operario</h1>

        <Link
          href="/dashboard/operarios"
          className="border px-3 py-2 rounded-lg text-sm"
        >
          Volver
        </Link>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">

        <input
          placeholder="Primer nombre"
          value={form.nombre1}
          onChange={(e) => updateField("nombre1", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
          required
        />

        <input
          placeholder="Segundo nombre"
          value={form.nombre2}
          onChange={(e) => updateField("nombre2", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
        />

        <input
          placeholder="Primer apellido"
          value={form.apellido1}
          onChange={(e) => updateField("apellido1", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
          required
        />

        <input
          placeholder="Segundo apellido"
          value={form.apellido2}
          onChange={(e) => updateField("apellido2", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
        />

        <input
          placeholder="Documento"
          value={form.numero_documento}
          onChange={(e) => updateField("numero_documento", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
          required
        />

        <input
          placeholder="Email"
          type="email"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
          required
        />

        <input
          placeholder="Password"
          type="password"
          value={form.password}
          onChange={(e) => updateField("password", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
          required
        />

        <select
          value={form.id_titulo_principal}
          onChange={(e) =>
            updateField("id_titulo_principal", e.target.value)
          }
          className="w-full border rounded-lg px-3 py-2"
          required
        >
          <option value="">Seleccionar título</option>
          {titulosQuery.data?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.placa_mina}
            </option>
          ))}
        </select>

        {frentesQuery.data && (
          <div>
            <div className="text-sm font-medium mb-2">Frentes</div>

            {frentesQuery.data.map((f) => (
              <label key={f.id} className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.ids_frentes.includes(f.id)}
                  onChange={() => toggleFrente(f.id)}
                />
                {f.nombre}
              </label>
            ))}
          </div>
        )}

        <input
          placeholder="Teléfono"
          value={form.telefono}
          onChange={(e) => updateField("telefono", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
        />

        <input
          placeholder="Tipo dirección"
          value={form.tipo_direccion}
          onChange={(e) => updateField("tipo_direccion", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
        />

        <input
          placeholder="Dirección"
          value={form.direccion}
          onChange={(e) => updateField("direccion", e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
        />

        <button
          type="submit"
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg"
        >
          Crear operario
        </button>
      </form>
    </main>
  );
}
