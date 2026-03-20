"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Suspense } from "react";

import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";
import { getMeApi } from "@/features/auth/me.api";

type FrenteProduccionListOut = {
  id: number;
  id_titulo_minero: number;
  nombre: string;
  lat: number;
  lng: number;
};

type TituloMineroListOut = {
  id: number;
  placa_mina: string;
  departamento: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
};

type SortKey = keyof FrenteProduccionListOut;
type SortDir = "asc" | "desc";

function PageContent() {
  const router = useRouter();
  const sp = useSearchParams();

  const idTituloMineroParam = sp.get("id_titulo_minero");
  const includeInactiveParam = sp.get("include_inactive");

  const [idTituloMinero, setIdTituloMinero] = React.useState<string>(
    idTituloMineroParam ?? ""
  );
  const [includeInactive, setIncludeInactive] = React.useState<boolean>(
    includeInactiveParam === "true"
  );

  const [sortKey, setSortKey] = React.useState<SortKey>("id");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  const [authChecked, setAuthChecked] = React.useState(false);

  React.useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let mounted = true;

    (async () => {
      try {
        const me = await getMeApi();
        if (!mounted) return;

        if (me?.rol !== "admin_gfd") {
          router.replace("/unauthorized");
          return;
        }

        setAuthChecked(true);
      } catch {
        return;
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  const { data: titulos } = useQuery({
    queryKey: ["titulos-mineros", { include_inactive: true }],
    enabled: authChecked,
    queryFn: async () => {
      const token = getToken();
      return apiFetch<TituloMineroListOut[]>(
        "/titulos-mineros?include_inactive=true",
        {
          method: "GET",
          token: token ?? undefined,
        }
      );
    },
  });

  const tituloById = React.useMemo(() => {
    const m = new Map<number, TituloMineroListOut>();
    (titulos ?? []).forEach((t) => m.set(t.id, t));
    return m;
  }, [titulos]);

  const queryKey = React.useMemo(() => {
    return [
      "frentes-produccion",
      {
        id_titulo_minero: idTituloMinero || null,
        include_inactive: includeInactive,
      },
    ];
  }, [idTituloMinero, includeInactive]);

  const { data: frentes, isLoading, error, refetch, isFetching } = useQuery({
    queryKey,
    enabled: authChecked,
    queryFn: async () => {
      const token = getToken();

      const params = new URLSearchParams();
      if (idTituloMinero.trim() !== "")
        params.set("id_titulo_minero", idTituloMinero.trim());
      if (includeInactive) params.set("include_inactive", "true");

      const qs = params.toString();

      return apiFetch<FrenteProduccionListOut[]>(
        `/frentes-produccion${qs ? `?${qs}` : ""}`,
        {
          method: "GET",
          token: token ?? undefined,
        }
      );
    },
  });

  const sorted = React.useMemo(() => {
    const rows = [...(frentes ?? [])];
    rows.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];

      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }

      const as = String(av ?? "");
      const bs = String(bv ?? "");
      return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
    return rows;
  }, [frentes, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function applyFilters() {
    const params = new URLSearchParams();
    if (idTituloMinero.trim() !== "")
      params.set("id_titulo_minero", idTituloMinero.trim());
    if (includeInactive) params.set("include_inactive", "true");

    const qs = params.toString();
    router.replace(`/admin/frentes-produccion${qs ? `?${qs}` : ""}`);
  }

  if (!authChecked) {
    return (
      <main className="p-6">
        <div className="rounded-xl border bg-white p-6">
          <p className="text-sm text-neutral-600">Cargando…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      {/* contenido igual que ya tenías */}
      {/* no cambia nada aquí */}
      {/* ... */}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6">Cargando…</div>}>
      <PageContent />
    </Suspense>
  );
}