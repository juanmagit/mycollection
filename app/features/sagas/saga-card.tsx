"use client";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { TMDB_IMAGE_BASE } from "../../config";
import {
  getFilmAffinityUrl,
  getTMDBBackdropUrl,
  getTMDBUrl,
} from "../../utils";
import { buildCatalogHref } from "../../utils/url-state";
import Badge, { BadgeType } from "../list/badge";
import { SagaGroup, SagaPartItem } from "./sagas-utils";

export type ExternalLinkProvider = "tmdb" | "filmaffinity";

interface SagaCardProps {
  saga: SagaGroup;
  provider: ExternalLinkProvider;
  highlighted?: boolean;
}

const getExternalUrl = (
  part: SagaPartItem,
  provider: ExternalLinkProvider
): string => {
  if (provider === "tmdb") {
    return getTMDBUrl(part.tmdbId);
  }
  return getFilmAffinityUrl(part.title || part.originalTitle, part.year ?? undefined);
};

export default function SagaCard({
  saga,
  provider,
  highlighted = false,
}: SagaCardProps) {
  const isAlmostComplete = saga.hasDetails && saga.missingReleasedCount === 1;

  return (
    <article
      id={`saga-${saga.id}`}
      className={`scroll-mt-20 bg-slate-900 border rounded-2xl overflow-hidden shadow-xl transition-all duration-300 ${
        highlighted
          ? "border-sky-500 ring-2 ring-sky-500/40"
          : saga.isComplete
            ? "border-emerald-500/25"
            : isAlmostComplete
              ? "border-amber-500/35"
              : "border-slate-800"
      }`}
    >
      {/* Header Banner */}
      <div className="relative overflow-hidden border-b border-slate-800/80">
        {saga.backdropPath && (
          <img
            src={getTMDBBackdropUrl(saga.backdropPath, "w780")}
            alt=""
            loading="lazy"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/85 to-slate-950/80 pointer-events-none" />

        <div className="relative p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
                  {saga.name}
                </h2>

                {/* Status pill */}
                {!saga.hasDetails ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                    Sin detalles TMDB
                  </span>
                ) : saga.isComplete ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <CheckCircle2 size={12} />
                    Completa
                  </span>
                ) : isAlmostComplete ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40">
                    <Sparkles size={12} />
                    ¡Solo falta 1!
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/25">
                    <AlertCircle size={12} />
                    Faltan {saga.missingReleasedCount}
                  </span>
                )}

                {saga.upcomingCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                    <Clock size={11} />+{saga.upcomingCount}{" "}
                    {saga.upcomingCount === 1 ? "próximamente" : "próximas"}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-400">
                <span className="font-semibold text-slate-200">
                  {saga.hasDetails
                    ? `${saga.ownedReleasedCount} de ${saga.totalReleasedCount} estrenadas en tu colección`
                    : `${saga.ownedCount} en tu colección`}
                </span>
                <span className="text-slate-600">•</span>
                <span>
                  {saga.watchedOwnedCount}/{saga.ownedCount} vistas
                </span>
              </div>
            </div>

            {saga.hasDetails && (
              <div className="flex items-center gap-2 shrink-0 bg-slate-950/75 border border-slate-800 px-3 py-1.5 rounded-xl">
                <span
                  className={`text-sm font-black font-mono ${
                    saga.isComplete ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {saga.completionPercentage}%
                </span>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          {saga.hasDetails && (
            <div className="w-full h-1.5 bg-slate-950/90 rounded-full overflow-hidden border border-slate-800/80">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  saga.isComplete
                    ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                    : isAlmostComplete
                      ? "bg-gradient-to-r from-amber-400 to-emerald-400"
                      : "bg-gradient-to-r from-sky-500 to-amber-400"
                }`}
                style={{ width: `${saga.completionPercentage}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Chronological Parts Grid */}
      <div className="p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3">
          {saga.parts.map((part, idx) => {
            if (part.isOwned && part.ownedMovie) {
              const isWatched = part.ownedMovie.trello.completed === true;
              const movieHref = buildCatalogHref({
                movieId: part.ownedMovie.trello.id,
              });

              return (
                <Link
                  key={part.tmdbId}
                  href={movieHref}
                  className="group flex flex-col gap-1.5 focus:outline-none"
                  title={`Abrir ${part.title} en tu catálogo`}
                >
                  <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-slate-950 border border-emerald-500/40 group-hover:border-sky-400 shadow-lg transition-all duration-300">
                    {part.posterPath ? (
                      <img
                        src={`${TMDB_IMAGE_BASE}w342${part.posterPath}`}
                        alt={part.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 p-2 text-center">
                        <Film size={24} className="mb-1" />
                        <span className="text-[10px] leading-tight">
                          Sin póster
                        </span>
                      </div>
                    )}

                    {/* Top Left: Part index + Quality */}
                    <div className="absolute top-1.5 left-1.5 flex flex-wrap gap-1 z-10 max-w-[75%]">
                      <span className="px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-black font-mono border border-white/10">
                        #{idx + 1}
                      </span>
                      {part.ownedMovie.trello.labels?.slice(0, 1).map((tag) => (
                        <Badge key={tag} type={tag as BadgeType}>
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    {/* Top Right: Watched status */}
                    <div className="absolute top-1.5 right-1.5 z-10">
                      {isWatched ? (
                        <div
                          className="bg-emerald-500 text-white p-1 rounded-full shadow border border-emerald-400/50"
                          title="Vista"
                        >
                          <svg
                            className="w-2.5 h-2.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={4}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </div>
                      ) : (
                        <div
                          className="bg-slate-900/85 text-slate-400 p-1 rounded-full border border-slate-700"
                          title="Pendiente"
                        >
                          <svg
                            className="w-2.5 h-2.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={3}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Bottom Owned Indicator */}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-1.5 pt-5 flex items-center justify-between">
                      <span className="text-[9px] font-black uppercase tracking-wider text-emerald-400">
                        En colección
                      </span>
                      {part.voteAverage > 0 && (
                        <span className="text-[9px] font-bold text-amber-400">
                          ★ {part.voteAverage.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="px-0.5">
                    <p className="text-[11px] font-semibold text-slate-200 group-hover:text-sky-300 leading-tight line-clamp-2 transition-colors">
                      {part.title}
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                      {part.year ?? "Sin año"}
                    </p>
                  </div>
                </Link>
              );
            }

            // Missing or Upcoming Movie
            const mainUrl = getExternalUrl(part, provider);
            const tmdbUrl = getExternalUrl(part, "tmdb");
            const faUrl = getExternalUrl(part, "filmaffinity");

            return (
              <div key={part.tmdbId} className="group flex flex-col gap-1.5">
                <div
                  className={`relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-slate-950 border-2 border-dashed transition-all duration-300 ${
                    part.isUpcoming
                      ? "border-indigo-500/40 hover:border-indigo-400"
                      : "border-amber-500/40 hover:border-amber-400"
                  }`}
                >
                  <a
                    href={mainUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 z-0"
                    title={`Buscar "${part.title}" en ${
                      provider === "tmdb" ? "TMDB" : "FilmAffinity"
                    }`}
                  >
                    {part.posterPath ? (
                      <img
                        src={`${TMDB_IMAGE_BASE}w342${part.posterPath}`}
                        alt={part.title}
                        loading="lazy"
                        className="w-full h-full object-cover opacity-50 grayscale group-hover:grayscale-0 group-hover:opacity-85 group-hover:scale-105 transition-all duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 p-2 text-center bg-slate-950">
                        <Film size={24} className="mb-1 opacity-60" />
                        <span className="text-[10px] leading-tight">
                          Sin póster
                        </span>
                      </div>
                    )}
                  </a>

                  {/* Top Left: Part index */}
                  <div className="absolute top-1.5 left-1.5 z-10 pointer-events-none">
                    <span className="px-1.5 py-0.5 rounded bg-black/75 text-slate-300 text-[9px] font-black font-mono border border-white/10">
                      #{idx + 1}
                    </span>
                  </div>

                  {/* Top Right: Quick external links on hover */}
                  <div className="absolute top-1.5 right-1.5 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
                    <a
                      href={tmdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="bg-slate-900/95 hover:bg-sky-600 text-slate-200 hover:text-white px-1.5 py-0.5 rounded text-[9px] font-bold border border-slate-700/70 transition-colors shadow"
                      title="Abrir en TMDB"
                    >
                      TMDB
                    </a>
                    <a
                      href={faUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="bg-slate-900/95 hover:bg-red-600 text-slate-200 hover:text-white px-1.5 py-0.5 rounded text-[9px] font-bold border border-slate-700/70 transition-colors shadow"
                      title="Abrir en FilmAffinity"
                    >
                      FA
                    </a>
                  </div>

                  {/* Bottom Missing / Upcoming Badge */}
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-1.5 pt-6 flex items-center justify-between pointer-events-none z-10">
                    {part.isUpcoming ? (
                      <span className="text-[9px] font-black uppercase tracking-wider text-indigo-300">
                        Próximamente
                      </span>
                    ) : (
                      <span className="text-[9px] font-black uppercase tracking-wider text-amber-400">
                        Te falta
                      </span>
                    )}
                    {part.voteAverage > 0 && !part.isUpcoming && (
                      <span className="text-[9px] font-bold text-amber-300/90">
                        ★ {part.voteAverage.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="px-0.5">
                  <a
                    href={mainUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-slate-400 group-hover:text-amber-300 leading-tight line-clamp-2 transition-colors flex items-start gap-1"
                  >
                    <span className="line-clamp-2 flex-1">{part.title}</span>
                    <ExternalLink
                      size={10}
                      className="shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    />
                  </a>
                  <p className="text-[10px] text-slate-600 font-mono mt-0.5">
                    {part.year ?? "Sin fecha"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
