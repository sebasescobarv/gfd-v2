import { Suspense } from "react";
import OperariosContent from "./OperariosContent";

export default function AdminOperariosPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-neutral-600">Cargando operarios...</div>
      }
    >
      <OperariosContent />
    </Suspense>
  );
}
