// frontend/app/operarios/produccion/page.tsx
"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getMeApi } from "@/features/auth/me.api";

export default function OperariosProduccionPage() {
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const me = await getMeApi();
        if (!mounted) return;

        if (me.rol !== "operario") {
          router.replace("/unauthorized");
        }
      } catch {
        // apiFetch ya maneja 401/403 con redirects
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  return (
    <main className="p-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">
          Registrar producción
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Antes de crear un registro, lee cuidadosamente las siguientes reglas.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6 max-w-3xl">
        <h2 className="text-base font-semibold text-neutral-900">
          Reglas para el registro de producción
        </h2>

        <ul className="mt-3 list-disc pl-5 space-y-2 text-sm text-neutral-700">
          <li>
            Una vez creada, el operario{" "}
            <span className="font-medium">no puede modificar</span> la producción.
          </li>
          <li>
            Si comete un error al registro, debe comunicarse con su{" "}
            <span className="font-medium">titular minero</span> o con la{" "}
            <span className="font-medium">empresa GFD</span> para hacer el reporte
            del error y que ellos gestionen la respectiva modificación.
          </li>
          <li>
            Todas las producciones son objeto de{" "}
            <span className="font-medium">auditoría</span>. Por eso, no deben haber
            errores y, si los hay, deben ser anunciados por los canales de
            comunicación adecuados.
          </li>
        </ul>

        <div className="mt-6">
          <Link
            href="/operarios/produccion/new"
            className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Registrar nueva producción
          </Link>
        </div>
      </div>
    </main>
  );
}
