import { apiFetch } from "@/shared/api/client"
import type { TituloMineroMapItem } from "../types"

export async function getTitulosMinerosMap(token: string) {
  return apiFetch<TituloMineroMapItem[]>("/titulos-mineros", { token })
}
