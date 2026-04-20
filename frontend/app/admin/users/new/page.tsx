// app/admin/users/new/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { createUserApi } from "@/features/users/create.api";

type Me = {
  id: number;
  rol: string;
};

const formSchema = z.object({
  nombre1: z.string().min(1, "Nombre 1 es requerido"),
  nombre2: z.string().optional(),
  apellido1: z.string().min(1, "Apellido 1 es requerido"),
  apellido2: z.string().optional(),
  tipo_documento: z.string().min(1, "Tipo de documento es requerido"),
  numero_documento: z.string().min(1, "Número de documento es requerido"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),

  // 🚫 Operario NO se crea aquí (requiere perfil)
  rol: z.enum(["admin_gfd", "titular"], {
    message: "Rol es requerido",
  }),

  is_active: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export default function AdminUsersNewPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [checkingAccess, setCheckingAccess] = useState(true);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const token = useMemo(() => getToken(), []);

  const [created, setCreated] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    reset,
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
      rol: "titular",
      is_active: true,
    },
  });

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

  const onSubmit = async (values: FormValues) => {
    if (!token) {
      router.replace("/login");
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await createUserApi(
        {
          nombre1: values.nombre1.trim(),
          nombre2: values.nombre2?.trim() ? values.nombre2.trim() : null,
          apellido1: values.apellido1.trim(),
          apellido2: values.apellido2?.trim() ? values.apellido2.trim() : null,
          tipo_documento: values.tipo_documento,
          numero_documento: values.numero_documento.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
          rol: values.rol,
          is_active: values.is_active,
        },
        token
      );

      await queryClient.invalidateQueries({ queryKey: ["users"] });

      setCreated(true);
    } catch (err: any) {
      if (err?.kind === "Validation") {
        const fieldErrors: Record<string, string> = err.fieldErrors ?? {};

        Object.entries(fieldErrors).forEach(([field, message]) => {
          setError(field as keyof FormValues, {
            type: "server",
            message,
          });
        });

        setSubmitError("Revisa los campos marcados.");
        return;
      }

      setSubmitError("No se pudo crear el usuario. Intenta nuevamente.");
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

  if (created) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-neutral-900">
            Crear usuario
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Green Field — Asistencia a la producción minera
          </p>
        </div>

        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 shadow-sm">
          <div className="mb-1 text-base font-semibold text-green-900">
            Usuario creado exitosamente
          </div>
          <p className="mb-5 text-sm text-green-800">
            El nuevo usuario fue registrado en el sistema.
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
              onClick={() => router.push("/admin/users")}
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
            Crear usuario
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Green Field — Asistencia a la producción minera
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/users"
            className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm hover:bg-neutral-50"
          >
            Volver
          </Link>
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <div className="font-semibold">Importante</div>
        <div className="mt-1">
          Los <span className="font-medium">operarios</span> no se crean como
          usuario estándar, porque requieren asignación a{" "}
          <span className="font-medium">Título minero</span> y{" "}
          <span className="font-medium">Titular</span>.
        </div>
        <div className="mt-2">
          <Link
            href="/admin/operarios/new"
            className="font-semibold text-green-800 underline underline-offset-2 hover:text-green-900"
          >
            Crear operario →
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
                  placeholder="usuario@gfd.local"
                />
              }
            />

            <Field
              label="Rol"
              error={errors.rol?.message}
              input={
                <select
                  {...register("rol")}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-600"
                >
                  <option value="admin_gfd">Admin GFD</option>
                  <option value="titular">Titular</option>
                </select>
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
              {isSubmitting ? "Creando..." : "Crear usuario"}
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
      {error ? (
        <div className="mt-1 text-xs text-red-600">{error}</div>
      ) : null}
    </div>
  );
}
