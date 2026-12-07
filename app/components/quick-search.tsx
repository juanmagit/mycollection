"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Film, MapPin, Search, X } from "lucide-react";
import { TMDB_IMAGE_BASE } from "../config";
import { useCollection } from "../context/collection-context";
import { Movie } from "../types/types";
import { normalizeText } from "../utils";
import {
  buildCatalogHref,
  EMPTY_FILTER,
  parseCatalogSearchParams,
} from "../utils/url-state";

const MAX_DROPDOWN_RESULTS = 8;
const CATALOG_SYNC_DEBOUNCE_MS = 220;

interface QuickSearchProps {
  mobileExpanded?: boolean;
  onMobileExpandedChange?: (expanded: boolean) => void;
}

export default function QuickSearch({
  mobileExpanded = false,
  onMobileExpandedChange,
}: QuickSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { movies } = useCollection();

  const isCatalogRoute =
    pathname === "/" ||
    (!pathname.startsWith("/config") &&
      !pathname.startsWith("/stats") &&
      !pathname.startsWith("/sagas"));

  const urlTitle = isCatalogRoute ? searchParams.get("title") ?? "" : "";

  const [query, setQuery] = useState(urlTitle);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastPushedTitleRef = useRef(urlTitle);

  // Sync URL title changes (e.g. chip removal, clear filters, voice search, Back/Forward)
  useEffect(() => {
    if (!isCatalogRoute) {
      lastPushedTitleRef.current = "";
      return;
    }

    if (urlTitle !== lastPushedTitleRef.current) {
      lastPushedTitleRef.current = urlTitle;
      setQuery(urlTitle);
    }
  }, [isCatalogRoute, urlTitle]);

  // Live-filter the catalog while typing on the catalog route
  useEffect(() => {
    if (!isCatalogRoute) return;

    const trimmed = query.trim();
    if (trimmed === lastPushedTitleRef.current) return;

    const timer = setTimeout(() => {
      const parsed = parseCatalogSearchParams(searchParams);
      const nextFilter = { ...parsed.filter, title: trimmed };
      const href = buildCatalogHref({
        filter: nextFilter,
        sort: parsed.sort,
        movieId: null,
      });

      lastPushedTitleRef.current = trimmed;
      router.replace(href, { scroll: false });
      window.scrollTo({ top: 0, behavior: "instant" });
    }, CATALOG_SYNC_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, isCatalogRoute, searchParams, router]);

  // Auto-focus input when expanded on mobile
  useEffect(() => {
    if (mobileExpanded) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [mobileExpanded]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  const matchedMovies = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const normQuery = normalizeText(trimmed);
    const prefixMatches: Movie[] = [];
    const containsMatches: Movie[] = [];

    for (const movie of movies) {
      const title = normalizeText(movie.tmdb?.title || "");
      const originalTitle = normalizeText(movie.tmdb?.original_title || "");
      const trelloTitle = normalizeText(movie.trello?.title || "");

      if (
        title.startsWith(normQuery) ||
        originalTitle.startsWith(normQuery) ||
        trelloTitle.startsWith(normQuery)
      ) {
        prefixMatches.push(movie);
      } else if (
        title.includes(normQuery) ||
        originalTitle.includes(normQuery) ||
        trelloTitle.includes(normQuery)
      ) {
        containsMatches.push(movie);
      }
    }

    const byTitle = (a: Movie, b: Movie) =>
      normalizeText(a.tmdb?.title || a.trello.title).localeCompare(
        normalizeText(b.tmdb?.title || b.trello.title)
      );

    prefixMatches.sort(byTitle);
    containsMatches.sort(byTitle);

    return [...prefixMatches, ...containsMatches];
  }, [movies, query]);

  const dropdownResults = useMemo(
    () => matchedMovies.slice(0, MAX_DROPDOWN_RESULTS),
    [matchedMovies]
  );

  // Reset highlighted index when results change
  useEffect(() => {
    setActiveIndex(-1);
  }, [query]);

  const openMovie = useCallback(
    (movie: Movie) => {
      setIsOpen(false);
      setActiveIndex(-1);
      onMobileExpandedChange?.(false);
      inputRef.current?.blur();

      if (isCatalogRoute) {
        const parsed = parseCatalogSearchParams(searchParams);
        const href = buildCatalogHref({
          filter: { ...parsed.filter, title: query.trim() },
          sort: parsed.sort,
          movieId: movie.trello.id,
        });
        lastPushedTitleRef.current = query.trim();
        router.push(href, { scroll: false });
      } else {
        setQuery("");
        router.push(buildCatalogHref({ movieId: movie.trello.id }), {
          scroll: false,
        });
      }
    },
    [isCatalogRoute, onMobileExpandedChange, query, router, searchParams]
  );

  const applySearchToCatalog = useCallback(() => {
    const trimmed = query.trim();
    setIsOpen(false);
    setActiveIndex(-1);
    onMobileExpandedChange?.(false);
    inputRef.current?.blur();

    if (isCatalogRoute) {
      const parsed = parseCatalogSearchParams(searchParams);
      const href = buildCatalogHref({
        filter: { ...parsed.filter, title: trimmed },
        sort: parsed.sort,
        movieId: null,
      });
      lastPushedTitleRef.current = trimmed;
      router.replace(href, { scroll: false });
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (trimmed) {
      lastPushedTitleRef.current = trimmed;
      router.push(
        buildCatalogHref({
          filter: {
            ...EMPTY_FILTER,
            title: trimmed,
          },
        }),
        { scroll: true }
      );
    }
  }, [isCatalogRoute, onMobileExpandedChange, query, router, searchParams]);

  const handleClear = useCallback(() => {
    setQuery("");
    setActiveIndex(-1);

    if (isCatalogRoute && lastPushedTitleRef.current !== "") {
      const parsed = parseCatalogSearchParams(searchParams);
      const href = buildCatalogHref({
        filter: { ...parsed.filter, title: "" },
        sort: parsed.sort,
        movieId: parsed.movieId,
      });
      lastPushedTitleRef.current = "";
      router.replace(href, { scroll: false });
    }

    inputRef.current?.focus();
  }, [isCatalogRoute, router, searchParams]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
      onMobileExpandedChange?.(false);
      inputRef.current?.blur();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsOpen(true);
      if (dropdownResults.length > 0) {
        setActiveIndex((prev) =>
          prev < dropdownResults.length - 1 ? prev + 1 : 0
        );
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (dropdownResults.length > 0) {
        setActiveIndex((prev) =>
          prev > 0 ? prev - 1 : dropdownResults.length - 1
        );
      }
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && dropdownResults[activeIndex]) {
        openMovie(dropdownResults[activeIndex]);
      } else {
        applySearchToCatalog();
      }
    }
  };

  const showDropdown = isOpen && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          size={14}
          className="absolute left-3 text-slate-500 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar película..."
          aria-label="Buscador rápido de películas"
          className="w-full bg-slate-900/90 border border-slate-800 hover:border-slate-700 focus:border-sky-500 rounded-xl pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 transition-all"
        />

        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 text-slate-400 hover:text-white p-0.5 rounded transition-colors"
            title="Limpiar búsqueda"
            aria-label="Limpiar búsqueda"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Live Quick Results Dropdown */}
      {showDropdown && (
        <div className="absolute left-0 right-0 lg:left-auto lg:right-0 lg:w-80 top-full mt-2 bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden z-50">
          {dropdownResults.length > 0 ? (
            <>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70">
                {dropdownResults.map((movie, index) => {
                  const isHighlighted = index === activeIndex;
                  const title = movie.tmdb?.title || movie.trello.title;
                  const year = movie.tmdb?.release_date?.year;
                  const isWatched = movie.trello.completed === true;

                  return (
                    <button
                      key={movie.trello.id}
                      type="button"
                      onClick={() => openMovie(movie)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`w-full text-left px-3 py-2 flex items-center gap-2.5 transition-colors ${
                        isHighlighted
                          ? "bg-sky-600/20 text-white"
                          : "hover:bg-slate-800/70 text-slate-200"
                      }`}
                    >
                      <div className="w-8 h-12 rounded bg-slate-950 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                        {movie.tmdb?.poster_path ? (
                          <img
                            src={`${TMDB_IMAGE_BASE}w92${movie.tmdb.poster_path}`}
                            alt={title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Film size={14} className="text-slate-600" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-white truncate">
                          {title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px]">
                          {year && (
                            <span className="text-sky-400 font-semibold font-mono">
                              {year}
                            </span>
                          )}
                          <span
                            className={
                              isWatched ? "text-emerald-400" : "text-slate-500"
                            }
                          >
                            {isWatched ? "• Vista" : "• Pendiente"}
                          </span>
                          {movie.trello.labels?.slice(0, 1).map((tag) => (
                            <span
                              key={tag}
                              className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 text-[9px] font-bold uppercase text-slate-300"
                            >
                              {tag}
                            </span>
                          ))}
                          {movie.trello.location?.raw && (
                            <span className="inline-flex items-center gap-0.5 text-slate-400 font-mono">
                              <MapPin size={9} className="text-rose-400" />
                              {movie.trello.location.raw}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={applySearchToCatalog}
                className="w-full px-3 py-2 bg-slate-950/90 hover:bg-slate-800 border-t border-slate-800 text-[11px] font-semibold text-sky-400 flex items-center justify-between transition-colors"
              >
                <span>
                  Ver {matchedMovies.length}{" "}
                  {matchedMovies.length === 1 ? "resultado" : "resultados"} en
                  el catálogo
                </span>
                <span className="text-[10px] font-mono text-slate-500">↵</span>
              </button>
            </>
          ) : (
            <div className="px-4 py-5 text-center text-xs text-slate-400">
              No se encontraron películas para “{query.trim()}”.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
