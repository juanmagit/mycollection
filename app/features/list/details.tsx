import { useEffect, useState } from "react";
import Link from "next/link";
import { Filter, Movie } from "../../types/types";
import Badge, { BadgeType } from "./badge";
import CountryFlag from "../countryflag";
import ShelfLocation from "./shelf-location";
import { AlertTriangle, ArrowUpRight, ExternalLink, Film, Layers } from "lucide-react";
import {
  getCountryName,
  getFilmAffinityUrl,
  getTMDBBackdropUrl,
  getYouTubeEmbedUrl,
} from "../../utils";

export default function MovieDetails({
  selectedMovie,
  onClose,
  onFilterSelect,
}: {
  selectedMovie: Movie;
  onClose: () => void;
  onFilterSelect?: (partialFilter: Partial<Filter>) => void;
}) {
  const [showVideo, setShowVideo] = useState(false);
  const [backdropError, setBackdropError] = useState(false);

  const isMissingTmdb = !selectedMovie.tmdb?.title;
  const displayTitle = selectedMovie.tmdb?.title || selectedMovie.trello.title;
  const hasScore =
    typeof selectedMovie.tmdb?.vote_average === "number" &&
    selectedMovie.tmdb.vote_average > 0;

  const filmAffinityUrl = getFilmAffinityUrl(
    displayTitle,
    selectedMovie.tmdb?.release_date?.year ?? undefined
  );

  useEffect(() => {
    setShowVideo(false);
    setBackdropError(false);
  }, [selectedMovie]);

  // blocks background scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-300 cursor-pointer"
    >
      <div 
        className="bg-slate-900 w-full max-w-lg h-[80vh] sm:h-auto sm:max-h-[90vh] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="relative aspect-video w-full flex-shrink-0 bg-black">
          {selectedMovie.tmdb?.videoKey && showVideo ? (
            <iframe
              className="w-full h-full animate-in zoom-in-95 duration-300"
              src={getYouTubeEmbedUrl(selectedMovie.tmdb.videoKey)}
              title="YouTube video player"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          ) : (
            <div className="relative w-full h-full cursor-pointer group" onClick={() => selectedMovie.tmdb?.videoKey && setShowVideo(true)}>
              {selectedMovie.tmdb?.backdrop_path && !backdropError ? (
                <img
                  src={getTMDBBackdropUrl(selectedMovie.tmdb.backdrop_path)}
                  className="w-full h-full object-cover opacity-60"
                  alt={displayTitle}
                  decoding="async"
                  onError={() => setBackdropError(true)}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 flex items-center justify-center text-slate-700">
                  <Film size={44} />
                </div>
              )}
              {selectedMovie.tmdb?.videoKey && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-14 h-14 flex items-center justify-center bg-sky-600 rounded-full text-white shadow-xl group-hover:scale-110 transition-transform">
                    <svg className="w-8 h-8 fill-current ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  </div>
                </div>
              )}
            </div>
          )}
          
          <button onClick={onClose} className="absolute top-4 right-4 bg-black/50 hover:bg-black/80 text-white w-10 h-10 rounded-full flex items-center justify-center z-30">✕</button>
          {showVideo && (
            <button onClick={() => setShowVideo(false)} className="absolute top-4 left-4 bg-black/50 hover:bg-black/80 text-white px-3 py-1 rounded-full text-xs font-bold z-30">← Volver</button>
          )}
        </div>

        {/* title, duration and score */}
        <div className="p-6 pb-4 flex-shrink-0 border-b border-slate-800/50">
          <div className="flex justify-between items-start">
            <div className="flex-1 pr-4">
              <h2 className="text-2xl font-bold text-white leading-tight">{displayTitle}</h2>
              {selectedMovie.tmdb?.original_title && (
                <h3 className="text-base font-normal text-slate-400">{selectedMovie.tmdb.original_title}</h3>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                {selectedMovie.tmdb?.release_date?.year && (
                  <button
                    type="button"
                    onClick={() =>
                      onFilterSelect?.({
                        year: String(selectedMovie.tmdb.release_date.year),
                      })
                    }
                    className="text-sky-400 hover:text-sky-300 hover:underline text-sm font-bold transition-colors cursor-pointer"
                    title={`Filtrar por año ${selectedMovie.tmdb.release_date.year}`}
                  >
                    {selectedMovie.tmdb.release_date.year}
                  </button>
                )}
                {selectedMovie.tmdb?.release_date?.year && selectedMovie.tmdb?.runtime > 0 && (
                  <span className="text-slate-600 text-xs">•</span>
                )}
                {selectedMovie.tmdb?.runtime > 0 && (
                  <p className="text-slate-300 text-sm">
                    {selectedMovie.tmdb.runtime} min
                  </p>
                )}
                {selectedMovie.tmdb?.country_code?.map((countryCode: string, index: number) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => onFilterSelect?.({ country: countryCode })}
                    className="inline-flex items-center hover:scale-125 active:scale-95 transition-transform cursor-pointer rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    title={`Filtrar por país: ${getCountryName(countryCode)}`}
                    aria-label={`Filtrar por país: ${getCountryName(countryCode)}`}
                  >
                    <CountryFlag countryCode={countryCode} />
                  </button>
                ))}
                <div className="flex flex-wrap gap-1.5">
                  {selectedMovie.trello.labels?.map((label: string, index: number) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => onFilterSelect?.({ quality: label })}
                      className="hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                      title={`Filtrar por ${label}`}
                    >
                      <Badge type={label as BadgeType}>{label}</Badge>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {hasScore && (
              <div className="bg-slate-800 px-3 py-1 rounded-xl border border-slate-700 flex flex-col items-center min-w-[50px]">
                <span className="text-yellow-400 font-bold text-lg">⭐ {selectedMovie.tmdb.vote_average.toFixed(1)}</span>
              </div>
            )}
          </div>
          {selectedMovie.tmdb?.genres && selectedMovie.tmdb.genres.length > 0 && (
            <div className="pt-2.5 flex flex-wrap gap-1.5 items-start">
              {selectedMovie.tmdb.genres.map((genre: string, index: number) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => onFilterSelect?.({ genre })}
                  className="hover:scale-105 hover:brightness-125 active:scale-95 transition-all cursor-pointer"
                  title={`Filtrar por género: ${genre}`}
                >
                  <Badge type={BadgeType.Genre}>{genre}</Badge>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* cast, director and overview */}
        <div className="px-6 py-0 overflow-y-auto flex-grow overscroll-contain touch-auto">
          {isMissingTmdb && (
            <div className="my-3 bg-amber-950/30 border border-amber-500/35 rounded-xl p-3 flex items-start gap-2.5 text-amber-200 text-xs leading-relaxed">
              <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <span>
                No se encontraron metadatos de esta película en TMDB. Revisa el
                título y el año entre corchetes <code>[AÑO]</code> en Trello y
                vuelve a sincronizar.
              </span>
            </div>
          )}
          
          {selectedMovie.trello.desc && (
            <div className="my-2 bg-sky-500/5 border-l-2 border-sky-500 p-2 rounded-r-xl">
              <p className="text-slate-300 text-sm leading-relaxed italic">
                "{selectedMovie.trello.desc}"
              </p>
            </div>
          )}

          {/* details */}
          {(selectedMovie.tmdb?.director || (selectedMovie.tmdb?.cast && selectedMovie.tmdb.cast.length > 0)) && (
            <div className="grid grid-cols-1 gap-4 text-sm border-b border-slate-800/50 py-3">
              {selectedMovie.tmdb?.director && (
                <div className="flex flex-col items-start">
                  <span className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mb-1.5">Director</span>
                  <button
                    type="button"
                    onClick={() =>
                      onFilterSelect?.({ director: selectedMovie.tmdb.director })
                    }
                    className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-sky-500/20 border border-slate-700/80 hover:border-sky-500/50 text-slate-200 hover:text-sky-300 text-xs font-semibold transition-all active:scale-95 cursor-pointer"
                    title={`Filtrar por director: ${selectedMovie.tmdb.director}`}
                  >
                    {selectedMovie.tmdb.director}
                  </button>
                </div>
              )}
              {selectedMovie.tmdb?.cast && selectedMovie.tmdb.cast.length > 0 && (
                <div className="flex flex-col">
                  <span className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mb-1.5">Reparto</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMovie.tmdb.cast.slice(0, 5).map((actor: string, index: number) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => onFilterSelect?.({ actor })}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-800/60 hover:bg-sky-500/20 border border-slate-700/70 hover:border-sky-500/50 text-slate-300 hover:text-sky-300 text-xs font-medium transition-all active:scale-95 cursor-pointer"
                        title={`Filtrar por reparto: ${actor}`}
                      >
                        {actor}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2 py-2">
            <span className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Sinopsis</span>
            <p className="text-slate-300 text-sm leading-relaxed">
              {selectedMovie.tmdb?.overview || "Sin sinopsis disponible."}
            </p>
          </div>

          {selectedMovie.tmdb?.collection && (
            <Link
              href={`/sagas?saga=${selectedMovie.tmdb.collection.id}`}
              className="flex items-center justify-between gap-3 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 hover:border-sky-500/50 hover:bg-slate-950 transition-all duration-200 group mt-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-400 flex items-center justify-center shrink-0">
                  <Layers size={18} />
                </div>
                <div className="min-w-0">
                  <span className="text-slate-500 font-bold uppercase tracking-widest text-[9px] block">
                    Parte de la saga
                  </span>
                  <span className="text-slate-200 group-hover:text-sky-300 text-xs font-bold truncate block transition-colors">
                    {selectedMovie.tmdb.collection.name}
                  </span>
                </div>
              </div>
              <ArrowUpRight
                size={16}
                className="text-slate-500 group-hover:text-sky-400 shrink-0 transition-colors"
              />
            </Link>
          )}

          {selectedMovie.trello.location && (
            <ShelfLocation location={selectedMovie.trello.location} />
          )}
        </div>

        {/* footer: buttons */}
        <div className="p-6 pt-3 border-t border-slate-800 bg-slate-900/50 backdrop-blur-sm mt-auto">
          <div className="flex gap-2 sm:gap-3">
            <a 
              href={selectedMovie.trello.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex-1 bg-sky-600 hover:bg-sky-500 text-white text-center py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-lg shadow-sky-900/20 active:scale-95 flex items-center justify-center gap-1.5"
            >
              <span>Abrir en Trello</span>
              <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </a>
            <a 
              href={filmAffinityUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex-1 bg-red-700 hover:bg-red-600 text-white text-center py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-lg shadow-red-900/20 active:scale-95 flex items-center justify-center gap-1.5"
            >
              <span>FilmAffinity</span>
              <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </a>
            <button 
              onClick={onClose}
              className="flex-none px-4 bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl font-bold text-xs sm:text-sm transition-all active:scale-95"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}