"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ComposedChart,
  Bar,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
} from "recharts";
import { apiFetch } from "@/shared/api/client";
import { getToken } from "@/shared/auth/token";

// ─── Types ────────────────────────────────────────────────────────────────────

type Intervalo = "day" | "week" | "month" | "year";

type KPIs = {
  cantidad_bruta_total: number;
  cantidad_pura_total: number;
  ley_mineral_promedio: number | null;
  titulos_activos: number;
  titulos_con_alertas: number;
};

type PeriodoOut = {
  periodo: string;
  cantidad_bruta: number;
  cantidad_pura: number;
};

type PorMineralOut = {
  id_mineral: number;
  nombre: string;
  cantidad_bruta: number;
  cantidad_pura: number;
};

type PorDepartamentoOut = {
  departamento: string | null;
  cantidad_bruta: number;
};

type PorTituloOut = {
  id: number;
  placa_mina: string;
  nombre_proyecto: string | null;
  titular: string;
  mineral: string | null;
  municipio: string | null;
  cantidad_bruta: number;
  cantidad_pura: number;
  ley_promedio: number | null;
  inversion_global: number | null;
  inversion_ejecutada: number | null;
};

type AlertaOut = {
  id: number;
  placa_mina: string;
  motivo: string;
  severidad: "alta" | "media" | "baja";
};

type DashboardData = {
  kpis: KPIs;
  serie_temporal: PeriodoOut[];
  por_mineral: PorMineralOut[];
  por_departamento: PorDepartamentoOut[];
  por_titulo: PorTituloOut[];
  alertas: AlertaOut[];
  por_frente: { id_frente: number; nombre: string; cantidad_bruta: number; cantidad_pura: number }[];
};

type MineralItem = { id: number; nombre: string };
type TituloItem = {
  id: number;
  placa_mina: string;
  nombre_proyecto: string | null;
  departamento: string | null;
  municipio: string | null;
};
type FrenteItem = { id: number; nombre: string };

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PIE_COLORS = [
  "#10b981", "#3b82f6", "#f59e0b", "#8b5cf6",
  "#ef4444", "#06b6d4", "#f97316", "#84cc16",
];

function fmt(n: number | null | undefined, decimals = 2): string {
  if (n == null) return "—";
  return n.toLocaleString("es-CO", { maximumFractionDigits: decimals });
}

function fmtPct(n: number | null | undefined): string {
  if (n == null) return "—";
  return `${fmt(n, 1)} %`;
}

function leyColor(ley: number | null): string {
  if (ley == null) return "#94a3b8";
  if (ley >= 15) return "#22c55e";
  if (ley >= 8) return "#eab308";
  return "#ef4444";
}

function formatPeriodo(iso: string, intervalo: Intervalo): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  if (intervalo === "year") return d.getUTCFullYear().toString();
  if (intervalo === "month")
    return d.toLocaleDateString("es-CO", { month: "short", year: "numeric", timeZone: "UTC" });
  if (intervalo === "week")
    return `Sem ${d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", timeZone: "UTC" })}`;
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", timeZone: "UTC" });
}

function inversionPct(row: PorTituloOut): number | null {
  if (!row.inversion_global || row.inversion_global === 0) return null;
  return ((row.inversion_ejecutada ?? 0) / row.inversion_global) * 100;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-lg bg-neutral-200 ${className ?? ""}`} />
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
      <Skeleton className="h-64" />
      <Skeleton className="h-48" />
    </div>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  alert,
}: {
  label: string;
  value: string;
  sub?: string;
  alert?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border bg-white p-4 shadow-sm ${
        alert ? "border-red-300" : "border-neutral-200"
      }`}
    >
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold ${
          alert ? "text-red-600" : "text-neutral-900"
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-0.5 text-xs text-neutral-400">{sub}</p>}
    </div>
  );
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3 text-xs shadow-lg">
      <p className="mb-1 font-medium text-neutral-700">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DashboardProduccionAdminPage() {
  const router = useRouter();
  const [token, setTokenState] = useState<string | null | undefined>(undefined);

  // Filters
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [idMineral, setIdMineral] = useState("");
  const [idTitulo, setIdTitulo] = useState("");
  const [idFrente, setIdFrente] = useState("");
  const [departamento, setDepartamento] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [intervalo, setIntervalo] = useState<Intervalo>("month");

  useEffect(() => {
    setTokenState(getToken());
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    if (!token) router.replace("/login");
  }, [token, router]);

  // ── Catalog queries ────────────────────────────────────────────────────────

  const mineralesQuery = useQuery({
    queryKey: ["minerales"],
    enabled: !!token,
    queryFn: () => apiFetch<MineralItem[]>("/minerales", { token: token! }),
  });

  const titulosQuery = useQuery({
    queryKey: ["titulos-mineros-list"],
    enabled: !!token,
    queryFn: () =>
      apiFetch<TituloItem[]>("/titulos-mineros", { token: token! }),
  });

  const frentesQuery = useQuery({
    queryKey: ["frentes-produccion", idTitulo],
    enabled: !!token && !!idTitulo,
    queryFn: () =>
      apiFetch<FrenteItem[]>(
        `/frentes-produccion?id_titulo_minero=${idTitulo}`,
        { token: token! }
      ),
  });

  // ── Dependent filter options ───────────────────────────────────────────────

  const departamentos = useMemo(() => {
    const depts = (titulosQuery.data ?? [])
      .map((t) => t.departamento)
      .filter(Boolean) as string[];
    return [...new Set(depts)].sort();
  }, [titulosQuery.data]);

  const municipios = useMemo(() => {
    const base = titulosQuery.data ?? [];
    const filtered = departamento
      ? base.filter((t) => t.departamento === departamento)
      : base;
    const muns = filtered.map((t) => t.municipio).filter(Boolean) as string[];
    return [...new Set(muns)].sort();
  }, [titulosQuery.data, departamento]);

  // When departamento changes, reset municipio
  useEffect(() => {
    setMunicipio("");
  }, [departamento]);

  // When titulo changes, reset frente
  useEffect(() => {
    setIdFrente("");
  }, [idTitulo]);

  // ── Dashboard data query ───────────────────────────────────────────────────

  const dashParams = useMemo(() => {
    const p = new URLSearchParams();
    if (fechaInicio) p.set("fecha_inicio", fechaInicio);
    if (fechaFin) p.set("fecha_fin", fechaFin);
    if (idMineral) p.set("id_mineral", idMineral);
    if (idTitulo) p.set("id_titulo_minero", idTitulo);
    if (idFrente) p.set("id_frente_produccion", idFrente);
    if (departamento) p.set("departamento", departamento);
    if (municipio) p.set("municipio", municipio);
    p.set("intervalo", intervalo);
    return p.toString();
  }, [fechaInicio, fechaFin, idMineral, idTitulo, idFrente, departamento, municipio, intervalo]);

  const dashQuery = useQuery({
    queryKey: ["dashboard-produccion", dashParams],
    enabled: !!token,
    queryFn: () =>
      apiFetch<DashboardData>(`/dashboard/admin/produccion?${dashParams}`, {
        token: token!,
      }),
  });

  if (token === undefined) return null;

  const data = dashQuery.data;
  const isLoading = dashQuery.isLoading;

  // ── Serie temporal formatted ───────────────────────────────────────────────

  const serieData = (data?.serie_temporal ?? []).map((row) => ({
    periodo: formatPeriodo(row.periodo, intervalo),
    Bruto: row.cantidad_bruta,
    Puro: row.cantidad_pura,
  }));

  // ── Ley por título (with semaphore color) ─────────────────────────────────

  const leyData = (data?.por_titulo ?? [])
    .filter((t) => t.ley_promedio != null)
    .slice(0, 15)
    .map((t) => ({
      name: t.placa_mina,
      ley: t.ley_promedio!,
      color: leyColor(t.ley_promedio),
    }));

  // ── Inversión por título ───────────────────────────────────────────────────

  const invData = (data?.por_titulo ?? [])
    .filter((t) => t.inversion_global && t.inversion_global > 0)
    .slice(0, 15)
    .map((t) => ({
      name: t.placa_mina,
      ejecutada: t.inversion_ejecutada ?? 0,
      global: t.inversion_global!,
      pct: inversionPct(t) ?? 0,
    }));

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            Dashboard de Producción
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Análisis integral de producción minera
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm hover:bg-neutral-50"
        >
          Volver
        </Link>
      </div>

      {/* ── Filters ── */}
      <div className="mb-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Filtros
        </h2>

        {/* Interval toggle */}
        <div className="mb-4 flex items-center gap-2">
          <span className="text-xs text-neutral-500">Intervalo:</span>
          {(["day", "week", "month", "year"] as Intervalo[]).map((i) => (
            <button
              key={i}
              onClick={() => setIntervalo(i)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                intervalo === i
                  ? "bg-emerald-600 text-white"
                  : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              {i === "day" ? "Día" : i === "week" ? "Semana" : i === "month" ? "Mes" : "Año"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {/* Fecha inicio */}
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Desde
            </label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          {/* Fecha fin */}
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Hasta
            </label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          {/* Mineral */}
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Mineral
            </label>
            <select
              value={idMineral}
              onChange={(e) => setIdMineral(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="">Todos</option>
              {(mineralesQuery.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Departamento */}
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Departamento
            </label>
            <select
              value={departamento}
              onChange={(e) => setDepartamento(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="">Todos</option>
              {departamentos.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Municipio */}
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Municipio
            </label>
            <select
              value={municipio}
              onChange={(e) => setMunicipio(e.target.value)}
              disabled={!departamento}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:opacity-50"
            >
              <option value="">Todos</option>
              {municipios.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Título */}
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Título
            </label>
            <select
              value={idTitulo}
              onChange={(e) => setIdTitulo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="">Todos</option>
              {(titulosQuery.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.placa_mina}
                </option>
              ))}
            </select>
          </div>

          {/* Frente */}
          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Frente
            </label>
            <select
              value={idFrente}
              onChange={(e) => setIdFrente(e.target.value)}
              disabled={!idTitulo}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:opacity-50"
            >
              <option value="">Todos</option>
              {(frentesQuery.data ?? []).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Clear button */}
        <div className="mt-3 flex justify-end">
          <button
            onClick={() => {
              setFechaInicio("");
              setFechaFin("");
              setIdMineral("");
              setIdTitulo("");
              setIdFrente("");
              setDepartamento("");
              setMunicipio("");
            }}
            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
          >
            Limpiar filtros
          </button>
        </div>
      </div>

      {/* ── Error state ── */}
      {dashQuery.isError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Error al cargar el dashboard. Verifique su sesión e intente nuevamente.
        </div>
      )}

      {/* ── Content ── */}
      {isLoading ? (
        <DashboardSkeleton />
      ) : data ? (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <KpiCard
              label="Producción bruta total"
              value={fmt(data.kpis.cantidad_bruta_total)}
              sub="toneladas"
            />
            <KpiCard
              label="Mineral puro total"
              value={fmt(data.kpis.cantidad_pura_total)}
              sub="toneladas"
            />
            <KpiCard
              label="Ley mineral promedio"
              value={fmtPct(data.kpis.ley_mineral_promedio)}
              sub="% de pureza"
            />
            <KpiCard
              label="Títulos activos"
              value={String(data.kpis.titulos_activos)}
            />
            <KpiCard
              label="Títulos con alertas"
              value={String(data.kpis.titulos_con_alertas)}
              alert={data.kpis.titulos_con_alertas > 0}
            />
          </div>

          {/* Charts grid (2 columns on large screens) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* 1. ComposedChart: bruto (bars) + puro (line) over time */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-neutral-700">
                Serie temporal — Bruto vs Puro
              </h3>
              {serieData.length === 0 ? (
                <p className="py-8 text-center text-xs text-neutral-400">
                  Sin datos para el período seleccionado
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <ComposedChart data={serieData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="periodo"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                    />
                    <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Bruto" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                    <Line
                      type="monotone"
                      dataKey="Puro"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* 2. PieChart: distribución por mineral */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-neutral-700">
                Distribución por mineral
              </h3>
              {data.por_mineral.length === 0 ? (
                <p className="py-8 text-center text-xs text-neutral-400">
                  Sin datos
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={data.por_mineral}
                      dataKey="cantidad_bruta"
                      nameKey="nombre"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ nombre, percent }: { nombre?: string; percent?: number }) =>
                        `${nombre ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`
                      }
                      labelLine={false}
                    >
                      {data.por_mineral.map((_, i) => (
                        <Cell
                          key={i}
                          fill={PIE_COLORS[i % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any) => [fmt(Number(value)), "Bruto"]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* 3. BarChart horizontal: producción por departamento */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-neutral-700">
                Producción por departamento
              </h3>
              {data.por_departamento.length === 0 ? (
                <p className="py-8 text-center text-xs text-neutral-400">
                  Sin datos
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={data.por_departamento}
                    layout="vertical"
                    margin={{ left: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="departamento"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      width={100}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar
                      dataKey="cantidad_bruta"
                      name="Bruto"
                      fill="#10b981"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* 4. BarChart vertical: ley mineral por título (semáforo) */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-neutral-700">
                Ley mineral por título
                <span className="ml-2 font-normal text-neutral-400">
                  (verde &gt;15%, amarillo 8–15%, rojo &lt;8%)
                </span>
              </h3>
              {leyData.length === 0 ? (
                <p className="py-8 text-center text-xs text-neutral-400">
                  Sin datos de ley mineral
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={leyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                      interval={0}
                      angle={-35}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      unit="%"
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(Number(v), 1)} %`, "Ley"]}
                    />
                    <Bar dataKey="ley" name="Ley %" radius={[4, 4, 0, 0]}>
                      {leyData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* 5. BarChart horizontal: inversión ejecutada vs global */}
          {invData.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-neutral-700">
                Inversión ejecutada vs global por título
              </h3>
              <ResponsiveContainer width="100%" height={Math.max(200, invData.length * 36)}>
                <BarChart data={invData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    width={90}
                  />
                  <Tooltip
                    formatter={(v: any, name: any) => [
                      `$ ${fmt(Number(v), 0)}`,
                      name === "ejecutada" ? "Ejecutada" : "Global",
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="global" name="Global" fill="#cbd5e1" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="ejecutada" name="Ejecutada" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top títulos table */}
          <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="border-b border-neutral-100 px-4 py-3">
              <h3 className="text-sm font-semibold text-neutral-700">
                Top títulos por producción
              </h3>
            </div>
            {data.por_titulo.length === 0 ? (
              <p className="p-4 text-sm text-neutral-500">Sin datos</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-neutral-100 bg-neutral-50 text-left">
                      <th className="px-4 py-3 font-medium text-neutral-600">Placa</th>
                      <th className="px-4 py-3 font-medium text-neutral-600">Titular</th>
                      <th className="px-4 py-3 font-medium text-neutral-600">Mineral</th>
                      <th className="px-4 py-3 font-medium text-neutral-600">Municipio</th>
                      <th className="px-4 py-3 text-right font-medium text-neutral-600">
                        Bruto
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-neutral-600">
                        Puro
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-neutral-600">
                        Ley
                      </th>
                      <th className="min-w-[120px] px-4 py-3 font-medium text-neutral-600">
                        Inversión
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.por_titulo.map((t) => {
                      const pct = inversionPct(t);
                      return (
                        <tr
                          key={t.id}
                          className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                        >
                          <td className="px-4 py-3 font-medium text-neutral-800">
                            {t.placa_mina}
                          </td>
                          <td className="px-4 py-3 text-neutral-700">{t.titular}</td>
                          <td className="px-4 py-3 text-neutral-600">
                            {t.mineral ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-neutral-600">
                            {t.municipio ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-right text-neutral-800">
                            {fmt(t.cantidad_bruta)}
                          </td>
                          <td className="px-4 py-3 text-right text-neutral-800">
                            {fmt(t.cantidad_pura)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className="font-medium"
                              style={{ color: leyColor(t.ley_promedio) }}
                            >
                              {fmtPct(t.ley_promedio)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {pct != null ? (
                              <div className="flex items-center gap-2">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">
                                  <div
                                    className="h-full rounded-full bg-emerald-500"
                                    style={{ width: `${Math.min(pct, 100)}%` }}
                                  />
                                </div>
                                <span className="w-10 text-right text-xs text-neutral-500">
                                  {fmt(pct, 0)}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-neutral-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Alerts panel */}
          {data.alertas.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
              <div className="border-b border-neutral-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-neutral-700">
                  Alertas
                  <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                    {data.alertas.length}
                  </span>
                </h3>
              </div>
              <ul className="divide-y divide-neutral-100">
                {data.alertas.map((alerta, i) => (
                  <li key={i} className="flex items-start gap-3 px-4 py-3">
                    <span
                      className={`mt-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        alerta.severidad === "alta"
                          ? "bg-red-100 text-red-700"
                          : alerta.severidad === "media"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {alerta.severidad.toUpperCase()}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-neutral-800">
                        {alerta.placa_mina}
                      </p>
                      <p className="text-xs text-neutral-500">{alerta.motivo}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
