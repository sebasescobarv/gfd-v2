// features/auth/me.api.ts
import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

export type UserRole = "admin_gfd" | "titular" | "operario";

export type MeResponse = {
  id: number;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  tipo_documento: string;
  numero_documento: string;
  email: string;
  rol: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
};

export async function getMeApi() {
  const token = getToken();
  return apiFetch<MeResponse>("/auth/me", {
    method: "GET",
    token: token ?? undefined,
  });
}
