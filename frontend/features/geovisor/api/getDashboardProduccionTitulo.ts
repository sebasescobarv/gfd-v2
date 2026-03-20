import { apiFetch } from "@/shared/api/client";

export type ProduccionDashboardTitulo = {
  id_titulo_minero: number;
  total_registros: number;
  total_bruto: number;
  unidad_bruto: string | null;
  total_puro: number;
  unidad_puro: string | null;
  ley_promedio: number | null;
  total_frentes_activos: number;
  primera_fecha: string | null;
  ultima_fecha: string | null;
};

export async function getDashboardProduccionTitulo(
  tituloId: number,
  token: string
) {
  return apiFetch<ProduccionDashboardTitulo>(
    `/produccion/dashboard/${tituloId}`,
    { token }
  );
}

