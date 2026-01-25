// features/users/create.api.ts
import { apiFetch } from "@/shared/api/client";

export type CreateUserInput = {
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  tipo_documento: string;
  numero_documento: string;
  email: string;
  password: string;
  rol: string;
  is_active: boolean;
};

export type UserOut = {
  id: number;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  tipo_documento: string;
  numero_documento: string;
  email: string;
  rol: string;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
};

export async function createUserApi(input: CreateUserInput, token: string) {
  return apiFetch<UserOut>("/users", {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });
}
