"use client";

import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import { getDashboardProduccionTitulo } from "@/features/geovisor/api/getDashboardProduccionTitulo";
import { getToken } from "@/shared/auth/token";

type MapItem = {
  id: number;
  placa_mina: string;
  nombre_proyecto: string | null;
  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
};

type DashboardProduccion = {
  id_titulo_minero: number;
  total_registros: number;
  total_bruto: number;
  unidad_bruto: string | null;
  total_puro: number;
  unidad_puro: string | null;
  primera_fecha: string | null;
  ultima_fecha: string | null;
};

const defaultIcon = L.icon({
  iconUrl: "/leaflet/marker-icon.png",
  iconRetinaUrl: "/leaflet/marker-icon-2x.png",
  shadowUrl: "/leaflet/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function formatFecha(value: string | null) {
  if (!value) return "Sin fecha";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

function formatNumber(value: number | null) {
  if (value === null || Number.isNaN(value)) return "N/A";
  return new Intl.NumberFormat("es-CO", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatUnidad(value: string | null) {
  if (!value) return "";
  if (value.trim().toLowerCase() === "string") return "";
  return value;
}

export default function MapView({ items }: { items: MapItem[] }) {
  const [mounted, setMounted] = useState(false);
  const [resumenes, setResumenes] = useState<
    Record<number, DashboardProduccion>
  >({});
  const [loadingTituloId, setLoadingTituloId] = useState<number | null>(null);
  const [errorTituloId, setErrorTituloId] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      setMounted(false);
    };
  }, []);

  const validItems = useMemo(
    () =>
      items.filter(
        (item) =>
          item.lat !== null &&
          item.lng !== null &&
          item.lat >= -90 &&
          item.lat <= 90 &&
          item.lng >= -180 &&
          item.lng <= 180
      ),
    [items]
  );

  const noCoordItems = useMemo(
    () =>
      items.filter(
        (item) =>
          item.lat === null ||
          item.lng === null ||
          item.lat < -90 ||
          item.lat > 90 ||
          item.lng < -180 ||
          item.lng > 180
      ),
    [items]
  );

  async function handleLoadResumen(tituloId: number) {
    if (resumenes[tituloId]) return;

    const token = getToken();
    if (!token) {
      setErrorTituloId(tituloId);
      return;
    }

    try {
      setLoadingTituloId(tituloId);
      setErrorTituloId(null);

      const data = await getDashboardProduccionTitulo(tituloId, token);

      setResumenes((prev) => ({
        ...prev,
        [tituloId]: data,
      }));
    } catch {
      setErrorTituloId(tituloId);
    } finally {
      setLoadingTituloId((prev) => (prev === tituloId ? null : prev));
    }
  }

  if (!mounted) {
    return (
      <div className="flex h-[500px] w-full items-center justify-center rounded-xl border border-neutral-200 bg-neutral-100 text-sm text-neutral-600">
        Cargando mapa...
      </div>
    );
  }

  return (
    <div className="space-y-4">
    <div className="h-[500px] w-full overflow-hidden rounded-xl border border-neutral-200">
      <MapContainer
        center={[6.2442, -75.5812]}
        zoom={6}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution="© OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {validItems.map((item) => {
          const resumen = resumenes[item.id];
          const isLoading = loadingTituloId === item.id;
          const hasError = errorTituloId === item.id;

          return (
            <Marker
              key={item.id}
              position={[item.lat as number, item.lng as number]}
              icon={defaultIcon}
            >
              <Popup
                eventHandlers={{
                  add: () => {
                    void handleLoadResumen(item.id);
                  },
                }}
              >
                <div className="min-w-[240px] text-sm">
                  <div className="font-semibold">
                    {item.nombre_proyecto ?? item.placa_mina}
                  </div>
                  {item.nombre_proyecto && (
                    <div className="text-xs text-neutral-500">{item.placa_mina}</div>
                  )}

                  <div className="mb-3 text-neutral-700">
                    {item.municipio ?? "Sin municipio"},{" "}
                    {item.departamento ?? "Sin departamento"}
                  </div>

                  {isLoading && (
                    <div className="text-neutral-600">
                      Cargando dashboard de producción...
                    </div>
                  )}

                  {hasError && (
                    <div className="text-red-600">
                      Error cargando dashboard de producción.
                    </div>
                  )}

                  {resumen && (
                    <div className="space-y-1">
                      <div>
                        <span className="font-medium">Registros:</span>{" "}
                        {resumen.total_registros}
                      </div>
                      <div>
                        <span className="font-medium">Bruto acumulado:</span>{" "}
                        {formatNumber(resumen.total_bruto)}{" "}
                        {formatUnidad(resumen.unidad_bruto)}
                      </div>
                      <div>
                        <span className="font-medium">Puro acumulado:</span>{" "}
                        {formatNumber(resumen.total_puro)}{" "}
                        {formatUnidad(resumen.unidad_puro)}
                      </div>
                      <div>
                        <span className="font-medium">Primera fecha:</span>{" "}
                        {formatFecha(resumen.primera_fecha)}
                      </div>
                      <div>
                        <span className="font-medium">Última fecha:</span>{" "}
                        {formatFecha(resumen.ultima_fecha)}
                      </div>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>

    {noCoordItems.length > 0 && (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-800">
          <span>⚠</span>
          <span>
            {noCoordItems.length}{" "}
            {noCoordItems.length === 1
              ? "título sin coordenadas"
              : "títulos sin coordenadas"}{" "}
            (no se muestran en el mapa)
          </span>
        </div>
        <ul className="space-y-1">
          {noCoordItems.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2 text-sm text-amber-700"
            >
              <span className="font-medium">
                {item.nombre_proyecto ?? item.placa_mina}
              </span>
              {item.nombre_proyecto && (
                <span className="text-xs text-amber-500">{item.placa_mina}</span>
              )}
              {(item.municipio || item.departamento) && (
                <span className="text-amber-600">
                  —{" "}
                  {[item.municipio, item.departamento]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              )}
              <span className="ml-auto text-xs text-amber-500">
                Sin lat/lng
              </span>
            </li>
          ))}
        </ul>
      </div>
    )}
    </div>
  );
}