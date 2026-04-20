// Redirige a produccion — frentes ya no es un recurso independiente
import { redirect } from "next/navigation";

export default function FrentesProduccionRedirect() {
  redirect("/admin/produccion");
}
