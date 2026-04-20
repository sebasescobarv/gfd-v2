// features/users/api.ts
import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

export type UserRole = "admin_gfd" | "titular" | "operario";

export type User = {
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

export async function listUsersApi() {
  const token = getToken();
  return apiFetch<User[]>("/users", {
    method: "GET",
    token: token ?? undefined,
  });
}

export type UserUpdatePayload = {
  nombre1?: string;
  nombre2?: string | null;
  apellido1?: string;
  apellido2?: string | null;
  numero_documento?: string;
  email?: string;
  is_active?: boolean;
};

export async function updateUserApi(userId: number, data: UserUpdatePayload) {
  const token = getToken();
  return apiFetch<User>(`/users/${userId}`, {
    method: "PATCH",
    token: token ?? undefined,
    body: data as unknown as Record<string, unknown>,
  });
}
