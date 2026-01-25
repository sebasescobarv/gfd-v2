// features/operarios/create.api.ts
import { apiFetch } from "@/shared/api/client";

export type OperarioCreateByAdminInput = {
  user: {
    nombre1: string;
    nombre2?: string | null;
    apellido1: string;
    apellido2?: string | null;
    tipo_documento: string;
    numero_documento: string;
    email: string;
    password: string;
    is_active?: boolean | null;
  };
  id_titular: number;
  id_titulo_principal: number;
};

export type OperarioOut = {
  id_usuario: number;
  id_titular: number;
  id_titulo_principal: number;
  telefono?: string | null;
  tipo_direccion?: string | null;
  direccion?: string | null;
};

export async function createOperarioApi(
  input: OperarioCreateByAdminInput,
  token: string
): Promise<OperarioOut> {
  return apiFetch<OperarioOut>("/operarios", {
    token,
    method: "POST",
    body: JSON.stringify(input),
  });
}
