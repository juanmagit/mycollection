"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clapperboard,
  Clock,
  Disc3,
  Film,
  Globe,
  Hourglass,
  Sparkles,
  Star,
  Tags,
  Users,
} from "lucide-react";
import { Filter, Movie } from "../../types/types";
import { buildCatalogHref } from "../../utils/url-state";
import CountryFlag from "../countryflag";
import RankedBarList from "./ranked-bar-list";
import RecordCard from "./record-card";
import {
  computeCollectionStats,
  filterMoviesByScope,
  formatDurationDays,
  formatDurationHours,
  getScopeBaseFilter,
  StatsScope,
} from "./stats-utils";

const SCOPE_OPTIONS: { id: StatsScope; label: string; emoji: string }[] = [
  { id: "all", label: "Toda la colección", emoji: "🎞️" },
  { id: "watched", label: "Vistas", emoji: "✅" },
  { id: "pending", label: "Pendientes", emoji: "⏳" },
  { id: "4k", label: "4K UHD", emoji: "✨" },
];

export default function CollectionStatsDashboard({
  movies,
}: {
  movies: Movie[];
}) {
  const [scope, setScope] = useState<StatsScope>("all");

  const scopedMovies = useMemo(
    () => filterMoviesByScope(movies, scope),
    [movies, scope]
  );

  const stats = useMemo(
    () => computeCollectionStats(scopedMovies),
    [scopedMovies]
  );

  const scopeCounts = useMemo(
    () => ({
      all: movies.length,
      watched: filterMoviesByScope(movies, "watched").length,
      pending: filterMoviesByScope(movies, "pending").length,
      "4k": filterMoviesByScope(movies, "4k").length,
    }),
    [movies]
  );

  const baseFilter = useMemo(() => getScopeBaseFilter(scope), [scope]);

  const makeFilterHref = (overrides: Partial<Filter>) =>
    buildCatalogHref({
      filter: {
        ...baseFilter,
        ...overrides,
      },
    });

  const makeMovieHref = (movie: Movie) =>
    buildCatalogHref({
      movieId: movie.trello.id,
    });

  if (movies.length === 0) {
    return (
      <section className="max-w-2xl mx-auto mt-10 bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center mx-auto mb-4">
          <BarChart3 size={28} />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">
          Aún no hay películas sincronizadas
        </h1>
        <p className="text-sm text-slate-400 mb-6">
          Sincroniza tu tablero de Trello en la pestaña de Configuración para
          generar las estadísticas de tu colección de Blu-ray.
        </p>
        <Link
          href="/config"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm transition-colors shadow-lg shadow-sky-900/30"
        >
          Ir a Configuración
        </Link>
      </section>
    );
  }

  // SVG Ring calculations for watched progress
  const ringRadius = 44;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (stats.watchedPercentage / 100) * ringCircumference;

  const maxDecadeCount = Math.max(1, ...stats.decades.map((d) => d.count));

  return (
    <section className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header + Scope Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <span>📊</span>
            <span>Estadísticas de la Colección</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pulsa en cualquier categoría, década, director, actor o récord para
            abrirlo directamente en tu catálogo.
          </p>
        </div>

        {/* Scope Selector */}
        <div
          className="inline-flex flex-wrap gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl shadow-inner self-start md:self-auto"
          role="tablist"
          aria-label="Filtrar estadísticas por subconjunto"
        >
          {SCOPE_OPTIONS.map((opt) => {
            const isActive = scope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setScope(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isActive
                    ? "bg-sky-600 text-white shadow-md shadow-sky-950/40"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                }`}
              >
                <span>{opt.emoji}</span>
                <span>{opt.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    isActive
                      ? "bg-sky-700/80 text-sky-100"
                      : "bg-slate-950 text-slate-500"
                  }`}
                >
                  {scopeCounts[opt.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty scope state */}
      {stats.totalMovies === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-400">
            No hay películas en este subconjunto de la colección.
          </p>
          <button
            type="button"
            onClick={() => setScope("all")}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-bold transition-colors"
          >
            Volver a toda la colección
          </button>
        </div>
      ) : (
        <>
          {/* Broken links alert banner */}
          {stats.brokenCount > 0 && (
            <Link
              href={buildCatalogHref({
                filter: { ...baseFilter, showBroken: true },
              })}
              className="flex items-center justify-between gap-3 bg-rose-950/30 hover:bg-rose-950/50 border border-rose-500/30 rounded-xl px-4 py-3 transition-colors group"
            >
              <div className="flex items-center gap-2.5 text-rose-300 text-xs font-semibold">
                <AlertTriangle size={16} className="text-rose-400 shrink-0" />
                <span>
                  Hay {stats.brokenCount}{" "}
                  {stats.brokenCount === 1
                    ? "película sin metadatos de TMDB (enlace roto)"
                    : "películas sin metadatos de TMDB (enlaces rotos)"}
                  .
                </span>
              </div>
              <span className="text-xs font-bold text-rose-300 group-hover:text-white underline shrink-0">
                Ver rotas →
              </span>
            </Link>
          )}

          {/* Top 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total */}
            <Link
              href={buildCatalogHref({ filter: baseFilter })}
              className="group bg-slate-900 border border-slate-800 hover:border-sky-500/50 rounded-2xl p-5 shadow-xl transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Películas
                </span>
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
                  <Film size={18} />
                </div>
              </div>
              <p className="text-3xl font-black text-white group-hover:text-sky-300 transition-colors">
                {stats.totalMovies}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {stats.genres.length} géneros • {stats.directors.length}{" "}
                directores
              </p>
            </Link>

            {/* Watched Progress */}
            <Link
              href={makeFilterHref({ showCompleted: true })}
              className="group bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-5 shadow-xl transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Vistas
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 size={18} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-black text-white group-hover:text-emerald-300 transition-colors">
                  {stats.watchedPercentage}%
                </p>
                <span className="text-xs font-mono text-emerald-400">
                  ({stats.watchedCount}/{stats.totalMovies})
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {stats.pendingCount} pendientes por ver
              </p>
            </Link>

            {/* Total Runtime */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Tiempo de cine
                </span>
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <Clock size={18} />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-white leading-tight">
                {formatDurationHours(stats.totalRuntimeMinutes)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {formatDurationDays(stats.totalRuntimeMinutes)} • media{" "}
                {stats.averageRuntimeMinutes} min
              </p>
            </div>

            {/* Average Rating */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Nota media TMDB
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Star size={18} />
                </div>
              </div>
              <div className="flex items-baseline gap-1.5">
                <p className="text-3xl font-black text-white">
                  {stats.moviesWithRatingCount > 0
                    ? stats.averageRating.toFixed(2)
                    : "—"}
                </p>
                {stats.moviesWithRatingCount > 0 && (
                  <span className="text-xs text-slate-500 font-semibold">
                    / 10
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Basada en {stats.moviesWithRatingCount} películas valoradas
              </p>
            </div>
          </div>

          {/* Visionado + Formato/Calidad Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Progreso de Visionado (Donut) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Progreso de Visionado
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Horas vistas vs pendientes en tu colección
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* SVG Donut */}
                <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                  <svg
                    className="w-full h-full -rotate-90"
                    viewBox="0 0 104 104"
                    aria-label={`${stats.watchedPercentage}% vistas`}
                  >
                    <circle
                      cx="52"
                      cy="52"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                      className="text-slate-800"
                    />
                    <circle
                      cx="52"
                      cy="52"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="text-emerald-500 transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-white">
                      {stats.watchedPercentage}%
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      Vistas
                    </span>
                  </div>
                </div>

                {/* Breakdown cards */}
                <div className="flex-1 w-full grid grid-cols-1 gap-3">
                  <Link
                    href={makeFilterHref({ showCompleted: true })}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-emerald-500/40 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                      <div>
                        <p className="text-xs font-bold text-slate-200 group-hover:text-emerald-300">
                          Vistas
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatDurationHours(stats.watchedRuntimeMinutes)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-black text-emerald-400 font-mono">
                        {stats.watchedCount}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {stats.watchedPercentage}%
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={makeFilterHref({ showCompleted: false })}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-sky-500/40 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                      <div>
                        <p className="text-xs font-bold text-slate-200 group-hover:text-sky-300">
                          Pendientes
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatDurationHours(stats.pendingRuntimeMinutes)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-black text-slate-200 font-mono">
                        {stats.pendingCount}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {100 - stats.watchedPercentage}%
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>

            {/* Formato / Calidad (4K vs FullHD vs DVD) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-amber-400">
                    <Disc3 size={18} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Formato y Calidad
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Distribución de ediciones 4K UHD, FullHD Blu-ray y DVD
                    </p>
                  </div>
                </div>

                {/* Stacked Bar */}
                <div className="w-full h-4 bg-slate-950 rounded-full overflow-hidden flex border border-slate-800 mb-5">
                  {stats.quality.uhd4k > 0 && (
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
                      style={{ width: `${stats.quality.uhd4kPercentage}%` }}
                      title={`4K UHD: ${stats.quality.uhd4k} (${stats.quality.uhd4kPercentage}%)`}
                    />
                  )}
                  {stats.quality.fullHd > 0 && (
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-sky-600 transition-all duration-500"
                      style={{ width: `${stats.quality.fullHdPercentage}%` }}
                      title={`FullHD: ${stats.quality.fullHd} (${stats.quality.fullHdPercentage}%)`}
                    />
                  )}
                  {stats.quality.dvd > 0 && (
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all duration-500"
                      style={{ width: `${stats.quality.dvdPercentage}%` }}
                      title={`DVD: ${stats.quality.dvd} (${stats.quality.dvdPercentage}%)`}
                    />
                  )}
                  {stats.quality.other > 0 && (
                    <div
                      className="h-full bg-slate-700 transition-all duration-500"
                      style={{ width: `${stats.quality.otherPercentage}%` }}
                      title={`Sin etiqueta: ${stats.quality.other} (${stats.quality.otherPercentage}%)`}
                    />
                  )}
                </div>
              </div>

              <div
                className={`grid gap-3 ${
                  stats.quality.other > 0
                    ? "grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-3"
                }`}
              >
                <Link
                  href={makeFilterHref({ quality: "4K" })}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-amber-500/25 hover:border-amber-400/60 transition-all group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-gradient-to-b from-amber-400 to-amber-600 text-black">
                      4K UHD
                    </span>
                    <Sparkles
                      size={13}
                      className="text-amber-400 opacity-70 group-hover:opacity-100"
                    />
                  </div>
                  <p className="text-2xl font-black text-white mt-2 font-mono">
                    {stats.quality.uhd4k}
                  </p>
                  <p className="text-[11px] text-amber-400/90 font-semibold">
                    {stats.quality.uhd4kPercentage}% del total
                  </p>
                </Link>

                <Link
                  href={makeFilterHref({ quality: "FullHD" })}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-sky-500/25 hover:border-sky-400/60 transition-all group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-gradient-to-b from-sky-500 to-sky-700 text-white">
                      FullHD
                    </span>
                    <Disc3
                      size={13}
                      className="text-sky-400 opacity-70 group-hover:opacity-100"
                    />
                  </div>
                  <p className="text-2xl font-black text-white mt-2 font-mono">
                    {stats.quality.fullHd}
                  </p>
                  <p className="text-[11px] text-sky-400/90 font-semibold">
                    {stats.quality.fullHdPercentage}% del total
                  </p>
                </Link>

                <Link
                  href={makeFilterHref({ quality: "DVD" })}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-purple-500/25 hover:border-purple-400/60 transition-all group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-gradient-to-b from-purple-500 to-purple-700 text-white">
                      DVD
                    </span>
                    <Disc3
                      size={13}
                      className="text-purple-400 opacity-70 group-hover:opacity-100"
                    />
                  </div>
                  <p className="text-2xl font-black text-white mt-2 font-mono">
                    {stats.quality.dvd}
                  </p>
                  <p className="text-[11px] text-purple-400/90 font-semibold">
                    {stats.quality.dvdPercentage}% del total
                  </p>
                </Link>

                {stats.quality.other > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-slate-700 text-slate-200">
                        Otros
                      </span>
                    </div>
                    <p className="text-2xl font-black text-slate-200 mt-2 font-mono">
                      {stats.quality.other}
                    </p>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      {stats.quality.otherPercentage}% sin etiqueta
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Decades Bar Chart */}
          {stats.decades.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-indigo-400">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Distribución por Década
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Pulsa una barra para filtrar esa década en tu catálogo
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500/80" />
                    Total
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    Vistas
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="flex items-end gap-2 sm:gap-3 h-48 min-w-[320px] pt-6">
                  {stats.decades.map((dec) => {
                    const totalHeightPct = Math.max(
                      8,
                      Math.round((dec.count / maxDecadeCount) * 100)
                    );
                    const watchedInsidePct =
                      dec.count > 0
                        ? Math.round((dec.watchedCount / dec.count) * 100)
                        : 0;

                    return (
                      <Link
                        key={dec.decade}
                        href={makeFilterHref({ decade: dec.decade })}
                        className="flex-1 min-w-[44px] h-full flex flex-col items-center justify-end group"
                        title={`Década ${dec.decade}s: ${dec.count} películas (${dec.watchedCount} vistas)`}
                      >
                        <span className="text-[11px] font-bold font-mono text-slate-300 group-hover:text-sky-400 mb-1.5 transition-colors">
                          {dec.count}
                        </span>
                        <div className="w-full max-w-[52px] flex-1 flex items-end">
                          <div
                            className="w-full rounded-t-lg bg-indigo-500/35 border border-indigo-400/40 group-hover:border-sky-400 group-hover:bg-indigo-500/50 transition-all relative overflow-hidden"
                            style={{ height: `${totalHeightPct}%` }}
                          >
                            {watchedInsidePct > 0 && (
                              <div
                                className="absolute bottom-0 left-0 right-0 bg-emerald-500/75 group-hover:bg-emerald-400/85 transition-all"
                                style={{ height: `${watchedInsidePct}%` }}
                              />
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-slate-400 group-hover:text-white mt-2 transition-colors">
                          {dec.label}
                        </span>
                        <span className="text-[9px] text-slate-600 font-mono">
                          {dec.percentage}%
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Runtime Distribution Buckets */}
          {stats.moviesWithRuntimeCount > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-sky-400">
                  <Hourglass size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Distribución por Duración
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Rangos de duración compatibles con los filtros del catálogo
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {stats.runtimeBuckets.map((bucket) => (
                  <Link
                    key={bucket.id}
                    href={makeFilterHref({
                      minRuntime: bucket.minRuntime,
                      maxRuntime: bucket.maxRuntime,
                    })}
                    className="group p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-sky-500/50 transition-all flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors">
                        {bucket.label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {bucket.sublabel}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-3 mb-2">
                      <span className="text-2xl font-black font-mono text-sky-400">
                        {bucket.count}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {bucket.percentage}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500"
                        style={{ width: `${bucket.percentage}%` }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Rankings Grid: Genres, Directors, Actors, Countries */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RankedBarList
              title="Top Géneros"
              subtitle="Pulsa un género para verlo en el catálogo"
              icon={<Tags size={18} className="text-sky-400" />}
              accentBarClass="from-sky-500 to-cyan-400"
              accentTextClass="text-sky-400"
              items={stats.genres.map((g) => ({
                key: g.name,
                label: g.name,
                count: g.count,
                percentage: g.percentage,
                watchedCount: g.watchedCount,
                href: makeFilterHref({ genre: g.name }),
              }))}
            />

            <RankedBarList
              title="Top Directores"
              subtitle="Incluye nota media de sus películas en tu colección"
              icon={<Clapperboard size={18} className="text-amber-400" />}
              accentBarClass="from-amber-500 to-orange-400"
              accentTextClass="text-amber-400"
              items={stats.directors.map((d) => ({
                key: d.name,
                label: d.name,
                count: d.count,
                percentage: d.percentage,
                watchedCount: d.watchedCount,
                avgRating: d.avgRating,
                href: makeFilterHref({ director: d.name }),
              }))}
            />

            <RankedBarList
              title="Top Reparto"
              subtitle="Actores y actrices más frecuentes (Top 5 de TMDB)"
              icon={<Users size={18} className="text-purple-400" />}
              accentBarClass="from-purple-500 to-indigo-400"
              accentTextClass="text-purple-400"
              items={stats.actors.map((a) => ({
                key: a.name,
                label: a.name,
                count: a.count,
                percentage: a.percentage,
                watchedCount: a.watchedCount,
                href: makeFilterHref({ actor: a.name }),
              }))}
            />

            <RankedBarList
              title="Países de Producción"
              subtitle="Pulsa un país para filtrar tu colección"
              icon={<Globe size={18} className="text-emerald-400" />}
              accentBarClass="from-emerald-500 to-teal-400"
              accentTextClass="text-emerald-400"
              items={stats.countries.map((c) => ({
                key: c.code,
                label: c.name,
                count: c.count,
                percentage: c.percentage,
                leading: <CountryFlag countryCode={c.code} />,
                href: makeFilterHref({ country: c.code }),
              }))}
            />
          </div>

          {/* Records & Curiosities */}
          {(stats.records.oldest ||
            stats.records.newest ||
            stats.records.longest ||
            stats.records.shortest ||
            stats.records.highestRated ||
            stats.records.favoriteYear) && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Award size={18} className="text-amber-400" />
                <h2 className="text-base font-bold text-white">
                  Récords y Curiosidades
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {stats.records.highestRated && (
                  <RecordCard
                    label="Mejor valorada"
                    value={`★ ${stats.records.highestRated.tmdb.vote_average.toFixed(1)}`}
                    title={
                      stats.records.highestRated.tmdb.title ||
                      stats.records.highestRated.trello.title
                    }
                    subtitle={
                      stats.records.highestRated.tmdb.release_date?.year
                        ? String(stats.records.highestRated.tmdb.release_date.year)
                        : undefined
                    }
                    posterPath={stats.records.highestRated.tmdb.poster_path}
                    icon={<Star size={20} />}
                    accentClass="text-amber-300 bg-amber-500/15 border-amber-500/30"
                    href={makeMovieHref(stats.records.highestRated)}
                  />
                )}

                {stats.records.oldest && (
                  <RecordCard
                    label="Más antigua"
                    value={String(stats.records.oldest.tmdb.release_date?.year)}
                    title={
                      stats.records.oldest.tmdb.title ||
                      stats.records.oldest.trello.title
                    }
                    subtitle={stats.records.oldest.tmdb.director || undefined}
                    posterPath={stats.records.oldest.tmdb.poster_path}
                    icon={<Calendar size={20} />}
                    accentClass="text-indigo-300 bg-indigo-500/15 border-indigo-500/30"
                    href={makeMovieHref(stats.records.oldest)}
                  />
                )}

                {stats.records.newest && (
                  <RecordCard
                    label="Más reciente"
                    value={String(stats.records.newest.tmdb.release_date?.year)}
                    title={
                      stats.records.newest.tmdb.title ||
                      stats.records.newest.trello.title
                    }
                    subtitle={stats.records.newest.tmdb.director || undefined}
                    posterPath={stats.records.newest.tmdb.poster_path}
                    icon={<Sparkles size={20} />}
                    accentClass="text-sky-300 bg-sky-500/15 border-sky-500/30"
                    href={makeMovieHref(stats.records.newest)}
                  />
                )}

                {stats.records.longest && (
                  <RecordCard
                    label="Más larga"
                    value={`${stats.records.longest.tmdb.runtime} min`}
                    title={
                      stats.records.longest.tmdb.title ||
                      stats.records.longest.trello.title
                    }
                    subtitle={formatDurationHours(
                      stats.records.longest.tmdb.runtime
                    )}
                    posterPath={stats.records.longest.tmdb.poster_path}
                    icon={<Clock size={20} />}
                    accentClass="text-rose-300 bg-rose-500/15 border-rose-500/30"
                    href={makeMovieHref(stats.records.longest)}
                  />
                )}

                {stats.records.shortest && (
                  <RecordCard
                    label="Más corta"
                    value={`${stats.records.shortest.tmdb.runtime} min`}
                    title={
                      stats.records.shortest.tmdb.title ||
                      stats.records.shortest.trello.title
                    }
                    subtitle={
                      stats.records.shortest.tmdb.release_date?.year
                        ? String(stats.records.shortest.tmdb.release_date.year)
                        : undefined
                    }
                    posterPath={stats.records.shortest.tmdb.poster_path}
                    icon={<Hourglass size={20} />}
                    accentClass="text-emerald-300 bg-emerald-500/15 border-emerald-500/30"
                    href={makeMovieHref(stats.records.shortest)}
                  />
                )}

                {stats.records.favoriteYear && (
                  <RecordCard
                    label="Año con más películas"
                    value={`${stats.records.favoriteYear.count} películas`}
                    title={`Año ${stats.records.favoriteYear.year}`}
                    subtitle="Pulsa para ver todas las de ese año"
                    icon={<Calendar size={22} className="text-sky-400" />}
                    accentClass="text-sky-300 bg-sky-500/15 border-sky-500/30"
                    href={makeFilterHref({
                      year: stats.records.favoriteYear.year,
                    })}
                  />
                )}
              </div>
            </div>
          )}

          {/* Physical Shelves Overview */}
          {(stats.shelves.length > 0 || stats.unlocatedCount > 0) && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-sky-400">
                    <Archive size={18} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Resumen de Estanterías Físicas
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {stats.locatedCount} ubicadas en {stats.shelves.length}{" "}
                      {stats.shelves.length === 1 ? "estantería" : "estanterías"}
                      {stats.unlocatedCount > 0
                        ? ` • ${stats.unlocatedCount} sin etiqueta de ubicación`
                        : " • Toda la colección ubicada"}
                    </p>
                  </div>
                </div>
              </div>

              {stats.shelves.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {stats.shelves.map((shelf) => (
                    <div
                      key={shelf.shelf}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-white">
                          Estantería {shelf.shelf}
                        </span>
                        <span className="text-xs font-mono font-bold text-sky-400">
                          {shelf.movieCount} pelis
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden mb-1.5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500"
                          style={{ width: `${shelf.percentage}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {shelf.occupiedSlots} / {shelf.totalSlots} huecos con
                        películas ({shelf.percentage}%)
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
