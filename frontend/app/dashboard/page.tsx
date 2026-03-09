// app/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMeApi, type MeResponse } from "@/features/auth/me.api";

function Card({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href?: string;
}) {
  const content = (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 hover:bg-neutral-50 transition">
      <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
      <p className="mt-1 text-sm text-neutral-600">{description}</p>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {content}
      </Link>
    );
  }

  return content;
}

export default function DashboardPage() {
  const [me, setMe] = useState<MeResponse | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const data = await getMeApi();
        if (mounted) setMe(data);
      } catch {
        // apiFetch ya maneja 401/403 con redirects
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>

      <p className="mt-2 text-sm text-neutral-600">
        {me
          ? `Bienvenido, ${me.nombre1} ${me.apellido1} (${me.rol})`
          : "Cargando perfil..."}
      </p>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {me?.rol === "admin_gfd" && (
          <>
            <Card
              title="Administración"
              description="Gestión de usuarios, roles y auditoría."
            />
            <Card
              title="Usuarios"
              description="Accedé al módulo de usuarios desde el menú lateral."
            />
          </>
        )}

        {me?.rol === "titular" && (
          <>
            <Card
              title="Títulos mineros"
              description="Visualización y gestión de títulos asignados."
              href="/dashboard/titulos-mineros"
            />
            <Card
              title="Producción"
              description="Seguimiento de reportes y novedades operativas."
            />
          </>
        )}

        {me?.rol === "operario" && (
          <>
            <Card
              title="Operación"
              description="Acceso a tareas operativas y reportes diarios."
            />
            <Card
              title="Reportes"
              description="Carga y seguimiento de información de campo."
            />
          </>
        )}

        {!me && (
          <>
            <Card title="..." description="..." />
            <Card title="..." description="..." />
          </>
        )}
      </div>
    </main>
  );
}