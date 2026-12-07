"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Film,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Movie, TMDBCollectionDetails } from "../../types/types";
import { getCollectionDetails, getMovieCollection } from "../../api/tmdb";
import { ConfigStore } from "../config/config-store";
import SagaCard, { ExternalLinkProvider } from "./saga-card";
import {
  buildSagaGroups,
  computeSagasSummary,
  filterAndSortSagas,
  getMissingCollectionIds,
  getMoviesNeedingCollectionScan,
  getUniqueCollectionIds,
  SagaSortOption,
  SagaStatusFilter,
} from "./sagas-utils";

const STATUS_TABS: { id: SagaStatusFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "incomplete", label: "Incompletas" },
  { id: "complete", label: "Completas" },
  { id: "upcoming", label: "Con próximos estrenos" },
];

const SORT_OPTIONS: { id: SagaSortOption; label: string }[] = [
  { id: "almost-complete", label: "Casi completas primero" },
  { id: "most-missing", label: "Más entregas faltantes" },
  { id: "most-owned", label: "Más películas tuyas" },
  { id: "name-asc", label: "Nombre (A-Z)" },
];

interface SagasExplorerProps {
  movies: Movie[];
  setMovies: (movies: Movie[]) => void;
  collections: Record<string, TMDBCollectionDetails>;
  setCollections: (collections: Record<string, TMDBCollectionDetails>) => void;
}

export default function SagasExplorer({
  movies,
  setMovies,
  collections,
  setCollections,
}: SagasExplorerProps) {
  const searchParams = useSearchParams();
  const targetSagaId = searchParams.get("saga");

  const [statusFilter, setStatusFilter] = useState<SagaStatusFilter>("all");
  const [sortOption, setSortOption] =
    useState<SagaSortOption>("almost-complete");
  const [searchQuery, setSearchQuery] = useState("");
  const [provider, setProvider] = useState<ExternalLinkProvider>("filmaffinity");

  const [syncing, setSyncing] = useState(false);
  const [syncPhase, setSyncPhase] = useState("");
  const [syncCompleted, setSyncCompleted] = useState(0);
  const [syncTotal, setSyncTotal] = useState(0);
  const [syncError, setSyncError] = useState<string | null>(null);

  const autoFetchedMissingRef = useRef(false);
  const scrolledToTargetRef = useRef<string | null>(null);

  useEffect(() => {
    const savedProvider = localStorage.getItem(
      "suggestions_provider"
    ) as ExternalLinkProvider | null;
    if (savedProvider === "tmdb" || savedProvider === "filmaffinity") {
      setProvider(savedProvider);
    }
  }, []);

  const handleProviderChange = (nextProvider: ExternalLinkProvider) => {
    setProvider(nextProvider);
    localStorage.setItem("suggestions_provider", nextProvider);
  };

  const moviesNeedingScan = useMemo(
    () => getMoviesNeedingCollectionScan(movies),
    [movies]
  );

  const missingCollectionIds = useMemo(
    () => getMissingCollectionIds(movies, collections),
    [movies, collections]
  );

  const sagas = useMemo(
    () => buildSagaGroups(movies, collections),
    [movies, collections]
  );

  const summary = useMemo(() => computeSagasSummary(sagas), [sagas]);

  const visibleSagas = useMemo(
    () =>
      filterAndSortSagas(sagas, {
        statusFilter,
        query: searchQuery,
        sort: sortOption,
      }),
    [sagas, statusFilter, searchQuery, sortOption]
  );

  const syncSagas = useCallback(
    async ({
      scanMissingMovies = true,
      refreshAllCollections = false,
    }: {
      scanMissingMovies?: boolean;
      refreshAllCollections?: boolean;
    } = {}) => {
      const apiKey = ConfigStore.getInstance().getApiConfig()?.tmdbApiKey;
      if (!apiKey) {
        setSyncError(
          "Falta la API Key de TMDB. Configúrala primero en la pestaña de Configuración."
        );
        return;
      }

      setSyncing(true);
      setSyncError(null);
      setSyncCompleted(0);
      setSyncTotal(0);

      try {
        let updatedMovies = movies;

        // Phase 1: Scan existing movies that do not yet have `tmdb.collection`
        const toScan = scanMissingMovies
          ? getMoviesNeedingCollectionScan(movies)
          : [];

        if (toScan.length > 0) {
          setSyncPhase("Detectando a qué saga pertenece cada película...");
          setSyncTotal(toScan.length);
          setSyncCompleted(0);

          const collectionByTrelloId = new Map<
            string,
            Movie["tmdb"]["collection"]
          >();

          await Promise.all(
            toScan.map(async (movie) => {
              try {
                const col = await getMovieCollection(movie.tmdb.id);
                collectionByTrelloId.set(movie.trello.id, col);
              } catch (err) {
                console.error(
                  `Error obteniendo saga para ${movie.tmdb.title}:`,
                  err
                );
              } finally {
                setSyncCompleted((prev) => prev + 1);
              }
            })
          );

          updatedMovies = movies.map((movie) => {
            if (!collectionByTrelloId.has(movie.trello.id)) return movie;
            return {
              ...movie,
              tmdb: {
                ...movie.tmdb,
                collection: collectionByTrelloId.get(movie.trello.id) ?? null,
              },
            };
          });

          setMovies(updatedMovies);
          localStorage.setItem("my_movies", JSON.stringify(updatedMovies));
        }

        // Phase 2: Fetch TMDB /collection/{id} details
        const collectionIdsToFetch = refreshAllCollections
          ? getUniqueCollectionIds(updatedMovies)
          : getMissingCollectionIds(updatedMovies, collections);

        if (collectionIdsToFetch.length > 0) {
          setSyncPhase("Descargando entregas de cada saga desde TMDB...");
          setSyncTotal(collectionIdsToFetch.length);
          setSyncCompleted(0);

          const nextCollections: Record<string, TMDBCollectionDetails> = {
            ...collections,
          };

          await Promise.all(
            collectionIdsToFetch.map(async (colId) => {
              try {
                const details = await getCollectionDetails(colId);
                if (details) {
                  nextCollections[colId] = details;
                }
              } catch (err) {
                console.error(`Error cargando colección ${colId}:`, err);
              } finally {
                setSyncCompleted((prev) => prev + 1);
              }
            })
          );

          setCollections(nextCollections);
        }
      } catch (err: any) {
        setSyncError(
          err?.message || "Ocurrió un error al sincronizar las sagas con TMDB."
        );
      } finally {
        setSyncing(false);
        setSyncPhase("");
        setSyncCompleted(0);
        setSyncTotal(0);
      }
    },
    [movies, collections, setMovies, setCollections]
  );

  // Automatically fetch details for newly added sagas when movies are already scanned
  useEffect(() => {
    if (
      autoFetchedMissingRef.current ||
      syncing ||
      movies.length === 0 ||
      moviesNeedingScan.length > 0 ||
      missingCollectionIds.length === 0
    ) {
      return;
    }

    const apiKey = ConfigStore.getInstance().getApiConfig()?.tmdbApiKey;
    if (!apiKey) return;

    autoFetchedMissingRef.current = true;
    syncSagas({ scanMissingMovies: false, refreshAllCollections: false });
  }, [
    movies.length,
    moviesNeedingScan.length,
    missingCollectionIds.length,
    syncing,
    syncSagas,
  ]);

  // Smooth-scroll to highlighted saga if navigated with ?saga=<id>
  useEffect(() => {
    if (!targetSagaId || scrolledToTargetRef.current === targetSagaId) return;
    const el = document.getElementById(`saga-${targetSagaId}`);
    if (el) {
      scrolledToTargetRef.current = targetSagaId;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [targetSagaId, visibleSagas.length]);

  if (movies.length === 0) {
    return (
      <section className="max-w-2xl mx-auto mt-10 bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center mx-auto mb-4">
          <Layers size={28} />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">
          Aún no hay películas sincronizadas
        </h1>
        <p className="text-sm text-slate-400 mb-6">
          Sincroniza tu tablero de Trello en Configuración para descubrir las
          sagas de tu colección y qué entregas te faltan por completar.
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

  const progressPct =
    syncTotal > 0 ? Math.min(100, Math.round((syncCompleted / syncTotal) * 100)) : 0;

  return (
    <section className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <span>🎞️</span>
            <span>Sagas y Colecciones</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Agrupa tus Blu-rays por saga según TMDB y descubre qué entregas te
            faltan por conseguir.
          </p>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={() =>
            syncSagas({ scanMissingMovies: true, refreshAllCollections: true })
          }
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all self-start sm:self-auto ${
            syncing
              ? "bg-slate-800 text-slate-500 cursor-not-allowed"
              : "bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-950/30 active:scale-95"
          }`}
        >
          <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
          <span>
            {syncing
              ? "Sincronizando..."
              : moviesNeedingScan.length > 0
                ? "Analizar sagas"
                : "Actualizar sagas"}
          </span>
        </button>
      </div>

      {/* Sync Progress Bar */}
      {syncing && (
        <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-2 font-mono">
            <span>{syncPhase || "Consultando TMDB..."}</span>
            {syncTotal > 0 && (
              <span className="text-sky-400 font-bold">
                {syncCompleted} / {syncTotal} ({progressPct}%)
              </span>
            )}
          </div>
          {syncTotal > 0 && (
            <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Error banner */}
      {syncError && (
        <div className="bg-rose-950/30 border border-rose-500/35 rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-rose-300 font-medium">
            <AlertCircle size={16} className="text-rose-400 shrink-0" />
            <span>{syncError}</span>
          </div>
          <Link
            href="/config"
            className="text-xs font-bold text-rose-200 hover:text-white underline shrink-0"
          >
            Configuración
          </Link>
        </div>
      )}

      {/* One-time Scan Banner for Existing Local Movies */}
      {!syncing && moviesNeedingScan.length > 0 && (
        <div className="bg-gradient-to-r from-sky-950/60 to-indigo-950/50 border border-sky-500/35 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {moviesNeedingScan.length}{" "}
                {moviesNeedingScan.length === 1
                  ? "película pendiente de analizar"
                  : "películas pendientes de analizar"}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                Tus películas sincronizadas anteriormente aún no tienen el dato
                de saga de TMDB. Haz un escaneo rápido una sola vez para
                agruparlas (las futuras sincronizaciones lo guardarán
                automáticamente).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              syncSagas({
                scanMissingMovies: true,
                refreshAllCollections: false,
              })
            }
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs transition-all shrink-0 shadow-lg active:scale-95"
          >
            Analizar colección ahora
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      {sagas.length > 0 && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`text-left p-4 rounded-2xl border transition-all shadow-lg ${
                statusFilter === "all"
                  ? "bg-slate-900 border-sky-500/60 ring-1 ring-sky-500/30"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sagas totales
                </span>
                <Layers size={16} className="text-sky-400" />
              </div>
              <p className="text-2xl font-black text-white font-mono">
                {summary.totalSagas}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {summary.totalOwnedInSagas} películas en sagas
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("incomplete")}
              className={`text-left p-4 rounded-2xl border transition-all shadow-lg ${
                statusFilter === "incomplete"
                  ? "bg-slate-900 border-amber-500/60 ring-1 ring-amber-500/30"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Incompletas
                </span>
                <AlertCircle size={16} className="text-amber-400" />
              </div>
              <p className="text-2xl font-black text-amber-400 font-mono">
                {summary.incompleteCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Te faltan {summary.totalMissingMovies} entregas
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("complete")}
              className={`text-left p-4 rounded-2xl border transition-all shadow-lg ${
                statusFilter === "complete"
                  ? "bg-slate-900 border-emerald-500/60 ring-1 ring-emerald-500/30"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Completas
                </span>
                <CheckCircle2 size={16} className="text-emerald-400" />
              </div>
              <p className="text-2xl font-black text-emerald-400 font-mono">
                {summary.completeCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {summary.totalSagas > 0
                  ? `${Math.round(
                      (summary.completeCount / summary.totalSagas) * 100
                    )}% de tus sagas`
                  : "0%"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("upcoming")}
              className={`text-left p-4 rounded-2xl border transition-all shadow-lg ${
                statusFilter === "upcoming"
                  ? "bg-slate-900 border-indigo-500/60 ring-1 ring-indigo-500/30"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Próximas entregas
                </span>
                <Clock size={16} className="text-indigo-400" />
              </div>
              <p className="text-2xl font-black text-indigo-400 font-mono">
                {summary.totalUpcomingMovies}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                En {summary.sagasWithUpcomingCount}{" "}
                {summary.sagasWithUpcomingCount === 1 ? "saga" : "sagas"}
              </p>
            </button>
          </div>

          {/* Toolbar: Filters, Search, Sort, External Link Provider */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex flex-col gap-3 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Status Filter Tabs */}
              <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                {STATUS_TABS.map((tab) => {
                  const isActive = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        isActive
                          ? "bg-sky-600 text-white shadow"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Provider Toggle (for missing movies) */}
              <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 p-1 rounded-xl text-xs">
                <span className="text-slate-500 text-[10px] uppercase font-bold px-1.5 hidden sm:inline">
                  Faltantes en:
                </span>
                <button
                  type="button"
                  onClick={() => handleProviderChange("tmdb")}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    provider === "tmdb"
                      ? "bg-sky-500/20 text-sky-400 border border-sky-500/40"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  TMDB
                </button>
                <button
                  type="button"
                  onClick={() => handleProviderChange("filmaffinity")}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    provider === "filmaffinity"
                      ? "bg-red-500/20 text-red-400 border border-red-500/40"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  FilmAffinity
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar saga o película (ej: Alien, Señor de los Anillos...)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-9 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Sort dropdown */}
              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="sagas-sort"
                  className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
                >
                  Orden:
                </label>
                <select
                  id="sagas-sort"
                  value={sortOption}
                  onChange={(e) =>
                    setSortOption(e.target.value as SagaSortOption)
                  }
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-sky-500 transition-colors"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Sagas List */}
          {visibleSagas.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">
              <Film size={28} className="mx-auto text-slate-600 mb-2" />
              <p className="text-sm text-slate-400">
                No se encontraron sagas con los filtros actuales.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchQuery("");
                }}
                className="mt-3 px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-bold transition-colors"
              >
                Mostrar todas las sagas
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {visibleSagas.map((saga) => (
                <SagaCard
                  key={saga.id}
                  saga={saga}
                  provider={provider}
                  highlighted={targetSagaId === saga.id}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* No sagas found after full scan */}
      {sagas.length === 0 && moviesNeedingScan.length === 0 && !syncing && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">
          <Layers size={28} className="mx-auto text-slate-600 mb-2" />
          <p className="text-sm font-semibold text-slate-300">
            No se detectaron sagas en tu colección actual.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Solo las películas agrupadas en una colección oficial de TMDB
            aparecen aquí.
          </p>
        </div>
      )}
    </section>
  );
}
