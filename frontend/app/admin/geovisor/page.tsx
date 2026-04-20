"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getToken } from "@/shared/auth/token";
import { getTitulosMinerosMap } from "@/features/geovisor/api/getTitulosMinerosMap";
import type { TituloMineroMapItem } from "@/features/geovisor/types";
import dynamic from "next/dynamic";

const MapView = dynamic(() => import("@/features/geovisor/components/MapView"), {
  ssr: false,
});

export default function AdminGeovisorPage() {
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setToken(getToken());
  }, []);

  const titulosQuery = useQuery({
    queryKey: ["titulos-mineros-map"],
    enabled: !!token,
    queryFn: async () => getTitulosMinerosMap(token!),
  });

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Geovisor</h1>

      <p className="mt-2 text-sm text-neutral-600">
        Vista de mapa de títulos mineros y su producción.
      </p>

      {titulosQuery.isLoading && (
        <div className="mt-4 text-sm text-neutral-600">Cargando títulos...</div>
      )}

      {titulosQuery.isError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Error cargando títulos mineros.
        </div>
      )}

      {titulosQuery.data && titulosQuery.data.length === 0 && (
        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600">
          No hay títulos mineros registrados.
        </div>
      )}

      {titulosQuery.data && titulosQuery.data.length > 0 && (
        <div className="mt-4">
          <MapView items={titulosQuery.data} />
        </div>
      )}
    </div>
  );
}