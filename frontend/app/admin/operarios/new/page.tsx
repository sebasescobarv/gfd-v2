// app/admin/operarios/new/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { createOperarioApi } from "@/features/operarios/create.api";

type Me = { id: number; rol: string };

type TituloMineroListItem = {
  id: number;
  placa_mina: string;
  departamento?: string | null;
  municipio?: string | null;
};

type TituloMineroOut = {
  id: number;
  id_titular: number;
  placa_mina: string;
};

type UserOut = {
  id: number;
  nombre1: string;
  nombre2?: string | null;
  apellido1: string;
  apellido2?: string | null;
};

const formSchema = z.object({
  // user.*
  nombre1: z.string().min(1, "Nombre 1 es requerido"),
  nombre2: z.string().optional(),
  apellido1: z.string().min(1, "Apellido 1 es requerido"),
  apellido2: z.string().optional(),
  tipo_documento: z.string().min(1, "Tipo de documento es requerido"),
  numero_documento: z.string().min(1, "Número de documento es requerido"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  is_active: z.boolean(),

  // En el form manejamos IDs como string (por select/input hidden)
  id_titulo_minero: z
    .string()
    .min(1, "Título minero es requerido")
    .refine((v) => /^\d+$/.test(v), "Título minero inválido"),

  id_titular: z
    .string()
    .min(1, "Titular es requerido")
    .refine((v) => /^\d+$/.test(v), "Titular inválido"),
});

type FormValues = z.infer<typeof formSchema>;

function formatUserName(u: UserOut) {
  const parts = [u.nombre1, u.nombre2 ?? "", u.apellido1, u.apellido2 ?? ""]
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.join(" ");
}

function formatTituloLabel(t: TituloMineroListItem) {
  const place = [t.departamento, t.municipio].filter(Boolean).join(" · ");
  return place ? `${t.placa_mina} — ${place}` : t.placa_mina;
}

export default function AdminOperariosNewPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [checkingAccess, setCheckingAccess] = useState(true);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState(false);

  const token = useMemo(() => getToken(), []);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nombre1: "",
      nombre2: "",
      apellido1: "",
      apellido2: "",
      tipo_documento: "cedula",
      numero_documento: "",
      email: "",
      password: "",
      is_active: true,
      id_titulo_minero: "",
      id_titular: "",
    },
  });

  const selectedTituloIdStr = watch("id_titulo_minero");
  const selectedTituloId = Number(selectedTituloIdStr || 0);

  useEffect(() => {
    let mounted = true;

    async function run() {
      try {
        if (!token) {
          router.replace("/login");
          return;
        }

        const me = await apiFetch<Me>("/auth/me", { token });
        if (!mounted) return;

        if (me.rol !== "admin_gfd") {
          router.replace("/unauthorized");
          return;
        }

        setCheckingAccess(false);
      } catch {
        // 401/403 ya se manejan globalmente en apiFetch
      }
    }

    run();

    return () => {
      mounted = false;
    };
  }, [router, token]);

  // 1) Lista de títulos
  const titulosQuery = useQuery({
    queryKey: ["titulos-mineros", "list"],
    enabled: !!token && !checkingAccess,
    queryFn: async () =>
      apiFetch<TituloMineroListItem[]>("/titulos-mineros", { token: token! }),
  });

  // 2) Detalle del título seleccionado para obtener id_titular
  const tituloDetailQuery = useQuery({
    queryKey: ["titulos-mineros", "detail", selectedTituloId],
    enabled: !!token && !checkingAccess && selectedTituloId > 0,
    queryFn: async () =>
      apiFetch<TituloMineroOut>(`/titulos-mineros/${selectedTituloId}`, {
        token: token!,
      }),
  });

  const titularUserId = tituloDetailQuery.data?.id_titular ?? 0;

  // 3) Cargar nombre del titular
  const titularQuery = useQuery({
    queryKey: ["users", "detail", titularUserId],
    enabled: !!token && !checkingAccess && titularUserId > 0,
    queryFn: async () =>
      apiFetch<UserOut>(`/users/${titularUserId}`, { token: token! }),
  });

  // Auto-set id_titular (string) cuando cambia el título
  useEffect(() => {
    if (tituloDetailQuery.data?.id_titular) {
      setValue("id_titular", String(tituloDetailQuery.data.id_titular), {
        shouldValidate: true,
        shouldDirty: true,
      });
    } else {
      setValue("id_titular", "", { shouldValidate: true });
    }
  }, [setValue, tituloDetailQuery.data?.id_titular]);

  const onSubmit = async (values: FormValues) => {
    if (!token) {
      router.replace("/login");
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await createOperarioApi(
        {
          user: {
            nombre1: values.nombre1.trim(),
            nombre2: values.nombre2?.trim() ? values.nombre2.trim() : null,
            apellido1: values.apellido1.trim(),
            apellido2: values.apellido2?.trim() ? values.apellido2.trim() : null,
            tipo_documento: values.tipo_documento,
            numero_documento: values.numero_documento.trim(),
            email: values.email.trim().toLowerCase(),
            password: values.password,
            is_active: values.is_active,
          },
          id_titular: Number(values.id_titular),
          id_titulo_minero: Number(values.id_titulo_minero),
        },
        token
      );

      await queryClient.invalidateQueries({ queryKey: ["operarios"] });
      setCreated(true);
    } catch (err: any) {
      if (err?.kind === "Validation") {
        const fieldErrors: Record<string, string> = err.fieldErrors ?? {};

        Object.entries(fieldErrors).forEach(([field, message]) => {
          const normalized =
            field.startsWith("user.") ? field.replace("user.", "") : field;

          setError(normalized as keyof FormValues, {
            type: "server",
            message,
          });
        });

        setSubmitError("Revisa los campos marcados.");
        return;
      }

      setSubmitError("No se pudo crear el operario. Intenta nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkingAccess) {
    return (
      <div className="p-6">
        <div className="text-sm text-neutral-600">Verificando acceso...</div>
      </div>
    );
  }

  const titulos = titulosQuery.data ?? [];
  const titularName = titularQuery.data ? formatUserName(titularQuery.data) : "";

  if (created) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-neutral-900">
            Crear operario
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Operario = Usuario + Perfil (Titular + Título)
          </p>
        </div>

        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 shadow-sm">
          <div className="mb-1 text-base font-semibold text-green-900">
            Operario creado exitosamente
          </div>
          <p className="mb-5 text-sm text-green-800">
            El nuevo operario fue registrado y asignado al título minero.
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                reset();
                setCreated(false);
              }}
              className="rounded-xl border border-green-700 bg-white px-4 py-2 text-sm font-medium text-green-800 shadow-sm hover:bg-green-50"
            >
              Crear otro
            </button>
            <button
              onClick={() => router.push("/admin/operarios")}
              className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-800"
            >
              Volver a la lista
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Crear operario
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Operario = Usuario + Perfil (Titular + Título)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/operarios"
            className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm hover:bg-neutral-50"
          >
            Volver
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        {submitError ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {submitError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Asignación por título */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field
              label="Título minero"
              error={errors.id_titulo_minero?.message}
              input={
                <select
                  {...register("id_titulo_minero")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  disabled={titulosQuery.isLoading || titulosQuery.isError}
                >
                  <option value="">
                    {titulosQuery.isLoading
                      ? "Cargando títulos..."
                      : titulosQuery.isError
                      ? "No se pudieron cargar los títulos"
                      : "Selecciona un título"}
                  </option>
                  {titulos.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {formatTituloLabel(t)}
                    </option>
                  ))}
                </select>
              }
            />

            <Field
              label="Titular (auto)"
              error={errors.id_titular?.message}
              input={
                <input
                  value={
                    selectedTituloId > 0
                      ? tituloDetailQuery.isLoading
                        ? "Cargando titular..."
                        : tituloDetailQuery.isError
                        ? "No se pudo resolver el titular"
                        : titularQuery.isLoading
                        ? "Cargando nombre..."
                        : titularQuery.isError
                        ? `Titular #${titularUserId}`
                        : titularName || `Titular #${titularUserId}`
                      : "Selecciona un título"
                  }
                  readOnly
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-800 outline-none"
                />
              }
            />

            {/* Hidden field: se llena por efecto */}
            <input type="hidden" {...register("id_titular")} />
          </div>

          {/* Datos usuario */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field
              label="Nombre 1"
              error={errors.nombre1?.message}
              input={
                <input
                  {...register("nombre1")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  placeholder="Ej: Juan"
                />
              }
            />

            <Field
              label="Nombre 2 (opcional)"
              error={errors.nombre2?.message}
              input={
                <input
                  {...register("nombre2")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  placeholder="Ej: Carlos"
                />
              }
            />

            <Field
              label="Apellido 1"
              error={errors.apellido1?.message}
              input={
                <input
                  {...register("apellido1")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  placeholder="Ej: Pérez"
                />
              }
            />

            <Field
              label="Apellido 2 (opcional)"
              error={errors.apellido2?.message}
              input={
                <input
                  {...register("apellido2")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  placeholder="Ej: Gómez"
                />
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field
              label="Tipo de documento"
              error={errors.tipo_documento?.message}
              input={
                <select
                  {...register("tipo_documento")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                >
                  <option value="cedula">Cédula</option>
                  <option value="nit">NIT</option>
                  <option value="pasaporte">Pasaporte</option>
                </select>
              }
            />

            <Field
              label="Número de documento"
              error={errors.numero_documento?.message}
              input={
                <input
                  {...register("numero_documento")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  placeholder="Ej: 123456789"
                />
              }
            />

            <Field
              label="Estado"
              error={errors.is_active?.message}
              input={
                <label className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    {...register("is_active")}
                    className="h-4 w-4 accent-green-700"
                  />
                  <span className="text-neutral-800">Activo</span>
                </label>
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field
              label="Email"
              error={errors.email?.message}
              input={
                <input
                  {...register("email")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  placeholder="operario@gfd.local"
                />
              }
            />

            <Field
              label="Contraseña"
              error={errors.password?.message}
              input={
                <input
                  type="password"
                  {...register("password")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                  placeholder="••••••••"
                />
              }
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Creando..." : "Crear operario"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  input,
}: {
  label: string;
  error?: string;
  input: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium text-neutral-800">{label}</div>
      {input}
      {error ? <div className="mt-1 text-xs text-red-600">{error}</div> : null}
    </div>
  );
}
