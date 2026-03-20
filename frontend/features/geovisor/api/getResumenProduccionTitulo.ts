import { apiFetch } from "@/shared/api/client";

export type ProduccionResumenTitulo = {
  id_titulo_minero: number;
  total_registros: number;
  total_bruto: number;
  unidad_bruto: string | null;
  total_puro: number;
  unidad_puro: string | null;
  primera_fecha: string | null;
  ultima_fecha: string | null;
};

export async function getResumenProduccionTitulo(
  tituloId: number,
  token: string
) {
  return apiFetch<ProduccionResumenTitulo>(
    `/produccion/resumen/${tituloId}`,
    { token }
  );
}
