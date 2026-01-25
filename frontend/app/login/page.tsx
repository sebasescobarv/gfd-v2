"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginApi } from "@/features/auth/api";
import { setToken } from "@/shared/auth/token";
import BrandLogo from "@/shared/ui/BrandLogo";

const schema = z.object({
  email: z.string().min(1, "Email requerido").email("Email inválido"),
  password: z.string().min(1, "Contraseña requerida"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();

  const [result, setResult] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: FormValues) {
    setResult("");
    setErrorMsg("");

    try {
      const res = await loginApi(values);
      setToken(res.access_token);

      // Redirect inmediato al dashboard
      router.replace("/dashboard");
    } catch (err: any) {
      setErrorMsg(JSON.stringify(err, null, 2));
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 460 }}>
        <div
          style={{
            background: "white",
            border: "1px solid #d5dae3",
            borderRadius: 18,
            padding: 22,
            boxShadow: "0 10px 30px rgba(15, 71, 43, 0.10)",
          }}
        >
          <div style={{ display: "grid", justifyItems: "center", gap: 10, marginBottom: 18 }}>
            <BrandLogo size="md" />
            <div style={{ textAlign: "center" }}>
              <p style={{ margin: 0, fontSize: 13, color: "#556179" }}>
                Sistema de Gestión Minera
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: "grid", gap: 12 }}>
            <div style={{ width: "100%" }}>
              <label style={{ fontSize: 13, fontWeight: 600, display: "block" }}>Email</label>
              <input
                {...register("email")}
                placeholder="ejemplo@correo.com"
                style={{
                  width: "100%",
                  display: "block",
                  boxSizing: "border-box",
                  marginTop: 6,
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "1px solid #d5dae3",
                }}
              />
              {errors.email && (
                <div style={{ marginTop: 6, color: "crimson", fontSize: 13 }}>
                  {errors.email.message}
                </div>
              )}
            </div>

            <div style={{ width: "100%" }}>
              <label style={{ fontSize: 13, fontWeight: 600, display: "block" }}>Contraseña</label>
              <input
                type="password"
                {...register("password")}
                style={{
                  width: "100%",
                  display: "block",
                  boxSizing: "border-box",
                  marginTop: 6,
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "1px solid #d5dae3",
                }}
              />
              {errors.password && (
                <div style={{ marginTop: 6, color: "crimson", fontSize: 13 }}>
                  {errors.password.message}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                marginTop: 6,
                padding: "10px 12px",
                borderRadius: 12,
                border: "none",
                background: "#136c3d",
                color: "white",
                fontWeight: 700,
                cursor: "pointer",
                width: "100%",
              }}
            >
              {isSubmitting ? "Ingresando..." : "Ingresar"}
            </button>
          </form>

          {result && (
            <div
              style={{
                marginTop: 14,
                padding: 10,
                borderRadius: 12,
                border: "1px solid #b7ecc9",
                background: "#f2fbf5",
                color: "#0f472b",
                fontSize: 13,
              }}
            >
              {result}
            </div>
          )}

          {errorMsg && (
            <pre
              style={{
                marginTop: 14,
                padding: 10,
                borderRadius: 12,
                border: "1px solid #fecaca",
                background: "#fff0f0",
                color: "#7f1d1d",
                fontSize: 12,
                overflowX: "auto",
                whiteSpace: "pre-wrap",
              }}
            >
              {errorMsg}
            </pre>
          )}
        </div>

        <p style={{ marginTop: 14, textAlign: "center", fontSize: 12, color: "#6b7890" }}>
          © {new Date().getFullYear()} GFD — Asistencia a la producción minera
        </p>
      </div>
    </main>
  );
}
