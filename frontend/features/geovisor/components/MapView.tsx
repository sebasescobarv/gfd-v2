"use client";

import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type MapItem = {
  id: number;
  placa_mina: string;
  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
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

export default function MapView({ items }: { items: MapItem[] }) {
  const [mounted, setMounted] = useState(false);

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

  if (!mounted) {
    return (
      <div className="flex h-[500px] w-full items-center justify-center rounded-xl border border-neutral-200 bg-neutral-100 text-sm text-neutral-600">
        Cargando mapa...
      </div>
    );
  }

  return (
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

        {validItems.map((item) => (
          <Marker
            key={item.id}
            position={[item.lat as number, item.lng as number]}
            icon={defaultIcon}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold">{item.placa_mina}</div>
                <div>
                  {item.municipio ?? "Sin municipio"},{" "}
                  {item.departamento ?? "Sin departamento"}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}