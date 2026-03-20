"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginApi } from "@/features/auth/api";

const schema = z.object({
  username: z.string().min(1, "Usuario requerido"),
  password: z.string().min(1, "Contraseña requerida"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const [result, setResult] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: FormValues) {
    setResult("");
    setErrorMsg("");

    try {
      const res = await loginApi({
        email: values.username,
        password: values.password,
      });
      setResult(JSON.stringify(res, null, 2));
    } catch (err: any) {
      setErrorMsg(JSON.stringify(err, null, 2));
    }
  }

  return (
    <main style={{ padding: 24, maxWidth: 520 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>Login GFD</h1>

      <form onSubmit={handleSubmit(onSubmit)} style={{ marginTop: 16, display: "grid", gap: 12 }}>
        <label>
          Usuario
          <input
            {...register("username")}
            style={{ width: "100%", padding: 10, border: "1px solid #ccc", borderRadius: 8 }}
          />
          {errors.username && (
            <div style={{ color: "crimson", marginTop: 4 }}>{errors.username.message}</div>
          )}
        </label>

        <label>
          Contraseña
          <input
            type="password"
            {...register("password")}
            style={{ width: "100%", padding: 10, border: "1px solid #ccc", borderRadius: 8 }}
          />
          {errors.password && (
            <div style={{ color: "crimson", marginTop: 4 }}>{errors.password.message}</div>
          )}
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            padding: 12,
            borderRadius: 10,
            border: "none",
            background: "black",
            color: "white",
            cursor: "pointer",
          }}
        >
          {isSubmitting ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      {result && (
        <>
          <h2 style={{ marginTop: 20 }}>Respuesta OK</h2>
          <pre style={{ background: "#f6f6f6", padding: 12, borderRadius: 10 }}>{result}</pre>
        </>
      )}

      {errorMsg && (
        <>
          <h2 style={{ marginTop: 20, color: "crimson" }}>Error</h2>
          <pre style={{ background: "#fff0f0", padding: 12, borderRadius: 10 }}>{errorMsg}</pre>
        </>
      )}
    </main>
  );
}
