"use client";
import { Filter, Movie } from "../../types/types";
import MoviePoster from "../../components/movie-poster";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import FilterComponent from "../filter";
import MovieDetails from "./details";
import Badge, { BadgeType } from "./badge";
import SortComponent, { SortOption } from "../sort";
import { filterMovies, sortMovies } from "../../utils";
import { MoviesSummary } from "../../utils/movies-summary";
import Suggestions from "../suggestions";
import ActiveFiltersSummary from "./active-filters-summary";
import { useCollection } from "../../context/collection-context";
import {
  areFiltersEqual,
  buildCatalogHref,
  buildCatalogQueryString,
  EMPTY_FILTER,
  parseCatalogSearchParams,
} from "../../utils/url-state";

export default function MoviesList({
  movies,
  moviesSummary,
}: {
  movies: Movie[];
  moviesSummary: MoviesSummary;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    setLastCatalogHref,
    saveCatalogScroll,
    getCatalogScroll,
    openedMovieInAppRef,
  } = useCollection();

  const parsedUrl = useMemo(
    () => parseCatalogSearchParams(searchParams),
    [searchParams]
  );

  const [filter, setFilter] = useState<Filter>(parsedUrl.filter);
  const [sort, setSort] = useState<SortOption>(parsedUrl.sort);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isSortDrawerOpen, setIsSortDrawerOpen] = useState(false);

  const filterRef = useRef<Filter>(filter);
  const sortRef = useRef<SortOption>(sort);
  const movieIdRef = useRef<string | null>(parsedUrl.movieId);
  const isAnyDrawerOpenRef = useRef(false);
  const queryBeforeDrawerRef = useRef<string | null>(null);
  const pendingSyncQueryRef = useRef<string | null>(null);
  const isRestoringScrollRef = useRef(false);
  const shouldResetScrollAfterDrawerRef = useRef(false);
  const hasRestoredMountScrollRef = useRef(false);
  const prevMovieIdRef = useRef<string | null>(parsedUrl.movieId);

  filterRef.current = filter;
  sortRef.current = sort;
  movieIdRef.current = parsedUrl.movieId;

  const isAnyDrawerOpen = isFilterDrawerOpen || isSortDrawerOpen;
  isAnyDrawerOpenRef.current = isAnyDrawerOpen;

  const selectedMovie = useMemo(() => {
    if (!parsedUrl.movieId) return null;
    return movies.find((m) => m.trello.id === parsedUrl.movieId) ?? null;
  }, [movies, parsedUrl.movieId]);

  // Synchronous computation so grid height is known immediately on mount for scroll restoration
  const filteredMovies = useMemo(() => {
    const filtered = filterMovies(movies, filter);
    return sortMovies(filtered, sort);
  }, [movies, filter, sort]);

  // Scroll key represents the active catalog view (filters + sort, excluding movie modal)
  const catalogScrollKey = useMemo(
    () => buildCatalogQueryString({ filter, sort }),
    [filter, sort]
  );

  // Remember latest catalog URL so navigating back from /config restores filters & sort
  useEffect(() => {
    setLastCatalogHref(`/${catalogScrollKey}`);
  }, [catalogScrollKey, setLastCatalogHref]);

  // Sync external URL changes (e.g. Back/Forward, clicking "Mi Colección") into local state
  useEffect(() => {
    const currentQuery = searchParams.toString()
      ? `?${searchParams.toString()}`
      : "";

    if (isAnyDrawerOpenRef.current) {
      return;
    }

    if (pendingSyncQueryRef.current !== null) {
      if (currentQuery === pendingSyncQueryRef.current) {
        pendingSyncQueryRef.current = null;
      }
      return;
    }

    setFilter((prev) =>
      areFiltersEqual(prev, parsedUrl.filter) ? prev : parsedUrl.filter
    );
    setSort((prev) => (prev === parsedUrl.sort ? prev : parsedUrl.sort));
  }, [searchParams, parsedUrl]);

  // Track scroll position continuously while viewing the catalog (without scroll-locking overlays)
  const isScrollLocked = Boolean(selectedMovie) || isFilterDrawerOpen;

  useEffect(() => {
    const handleScroll = () => {
      if (isScrollLocked || isRestoringScrollRef.current) return;
      saveCatalogScroll(catalogScrollKey, window.scrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [catalogScrollKey, isScrollLocked, saveCatalogScroll]);

  // Restore scroll position on mount (e.g. returning from /config or reloading catalog)
  useLayoutEffect(() => {
    if (hasRestoredMountScrollRef.current) return;
    if (movies.length === 0) return;

    hasRestoredMountScrollRef.current = true;
    const savedY = getCatalogScroll(catalogScrollKey);
    if (savedY !== null && savedY > 0) {
      isRestoringScrollRef.current = true;
      window.scrollTo({ top: savedY, behavior: "instant" });
      const rafId = requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: "instant" });
        isRestoringScrollRef.current = false;
      });
      return () => {
        cancelAnimationFrame(rafId);
        isRestoringScrollRef.current = false;
      };
    }
  }, [movies.length, catalogScrollKey, getCatalogScroll]);

  // Keep scroll position intact when closing the movie modal (via Back button or Close button)
  useEffect(() => {
    const prevMovieId = prevMovieIdRef.current;
    prevMovieIdRef.current = parsedUrl.movieId;

    if (prevMovieId && !parsedUrl.movieId) {
      openedMovieInAppRef.current = false;
      const savedY = getCatalogScroll(catalogScrollKey);
      if (savedY !== null && Math.abs(window.scrollY - savedY) > 2) {
        isRestoringScrollRef.current = true;
        const rafId = requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, behavior: "instant" });
          isRestoringScrollRef.current = false;
        });
        return () => {
          cancelAnimationFrame(rafId);
          isRestoringScrollRef.current = false;
        };
      }
    }
  }, [parsedUrl.movieId, catalogScrollKey, getCatalogScroll, openedMovieInAppRef]);

  const scrollToTopCleanly = useCallback(() => {
    if (typeof window === "undefined") return;
    isRestoringScrollRef.current = true;
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
        isRestoringScrollRef.current = false;
      });
    });
  }, []);

  const replaceUrlWithState = useCallback(
    (nextFilter: Filter, nextSort: SortOption, shouldResetScroll = false) => {
      const nextQuery = buildCatalogQueryString({
        filter: nextFilter,
        sort: nextSort,
        movieId: movieIdRef.current,
      });

      if (isAnyDrawerOpenRef.current) {
        // Update current overlay history entry so reloading preserves edits
        if (typeof window !== "undefined") {
          const nextUrl = `${window.location.pathname}${nextQuery}${window.location.hash}`;
          window.history.replaceState(window.history.state, "", nextUrl);
        }
        return;
      }

      const currentQuery =
        typeof window !== "undefined" ? window.location.search : "";
      if (nextQuery !== currentQuery) {
        pendingSyncQueryRef.current = nextQuery;
        router.replace(`/${nextQuery}`, { scroll: shouldResetScroll });
      }
    },
    [router]
  );

  const resetScrollForQuery = useCallback(
    (nextFilter: Filter, nextSort: SortOption) => {
      const nextScrollKey = buildCatalogQueryString({
        filter: nextFilter,
        sort: nextSort,
      });
      saveCatalogScroll(nextScrollKey, 0);

      if (isAnyDrawerOpenRef.current) {
        shouldResetScrollAfterDrawerRef.current = true;
      }

      scrollToTopCleanly();
    },
    [saveCatalogScroll, scrollToTopCleanly]
  );

  const handleFilterChange = useCallback(
    (nextFilter: Filter) => {
      const changed = !areFiltersEqual(filterRef.current, nextFilter);
      filterRef.current = nextFilter;
      setFilter(nextFilter);
      if (changed) {
        resetScrollForQuery(nextFilter, sortRef.current);
      }
      replaceUrlWithState(nextFilter, sortRef.current, changed);
    },
    [replaceUrlWithState, resetScrollForQuery]
  );

  const handleSortChange = useCallback(
    (nextSort: SortOption) => {
      const changed = sortRef.current !== nextSort;
      sortRef.current = nextSort;
      setSort(nextSort);
      if (changed) {
        resetScrollForQuery(filterRef.current, nextSort);
      }
      replaceUrlWithState(filterRef.current, nextSort, changed);
    },
    [replaceUrlWithState, resetScrollForQuery]
  );

  const handleFilterDrawerOpenChange = useCallback((isOpen: boolean) => {
    if (isOpen && !isAnyDrawerOpenRef.current && typeof window !== "undefined") {
      queryBeforeDrawerRef.current = window.location.search;
    } else if (!isOpen) {
      const expectedQuery = buildCatalogQueryString({
        filter: filterRef.current,
        sort: sortRef.current,
        movieId: movieIdRef.current,
      });
      if (
        queryBeforeDrawerRef.current !== null &&
        expectedQuery !== queryBeforeDrawerRef.current
      ) {
        pendingSyncQueryRef.current = expectedQuery;
      }
    }
    setIsFilterDrawerOpen(isOpen);
  }, []);

  const handleSortDrawerOpenChange = useCallback((isOpen: boolean) => {
    if (isOpen && !isAnyDrawerOpenRef.current && typeof window !== "undefined") {
      queryBeforeDrawerRef.current = window.location.search;
    } else if (!isOpen) {
      const expectedQuery = buildCatalogQueryString({
        filter: filterRef.current,
        sort: sortRef.current,
        movieId: movieIdRef.current,
      });
      if (
        queryBeforeDrawerRef.current !== null &&
        expectedQuery !== queryBeforeDrawerRef.current
      ) {
        pendingSyncQueryRef.current = expectedQuery;
      }
    }
    setIsSortDrawerOpen(isOpen);
  }, []);

  const handleDrawerPopped = useCallback(() => {
    queryBeforeDrawerRef.current = null;
    const shouldResetScroll = shouldResetScrollAfterDrawerRef.current;
    shouldResetScrollAfterDrawerRef.current = false;

    const expectedQuery = buildCatalogQueryString({
      filter: filterRef.current,
      sort: sortRef.current,
      movieId: movieIdRef.current,
    });
    const currentQuery =
      typeof window !== "undefined" ? window.location.search : "";

    if (currentQuery !== expectedQuery) {
      pendingSyncQueryRef.current = expectedQuery;
      router.replace(`/${expectedQuery}`, { scroll: shouldResetScroll });
    } else {
      pendingSyncQueryRef.current = null;
    }

    if (shouldResetScroll) {
      scrollToTopCleanly();
    }
  }, [router, scrollToTopCleanly]);

  const handleSelectMovie = useCallback(
    (movie: Movie) => {
      saveCatalogScroll(catalogScrollKey, window.scrollY);
      openedMovieInAppRef.current = true;
      const href = buildCatalogHref({
        filter: filterRef.current,
        sort: sortRef.current,
        movieId: movie.trello.id,
      });
      router.push(href, { scroll: false });
    },
    [catalogScrollKey, openedMovieInAppRef, router, saveCatalogScroll]
  );

  const handleCloseMovie = useCallback(() => {
    if (openedMovieInAppRef.current) {
      openedMovieInAppRef.current = false;
      router.back();
    } else {
      const href = buildCatalogHref({
        filter: filterRef.current,
        sort: sortRef.current,
        movieId: null,
      });
      router.replace(href, { scroll: false });
    }
  }, [openedMovieInAppRef, router]);

  const handleApplyFilterFromMovie = useCallback(
    (partialFilter: Partial<Filter>) => {
      const nextFilter: Filter = { ...EMPTY_FILTER, ...partialFilter };
      filterRef.current = nextFilter;
      movieIdRef.current = null;
      openedMovieInAppRef.current = false;
      setFilter(nextFilter);

      const nextQuery = buildCatalogQueryString({
        filter: nextFilter,
        sort: sortRef.current,
        movieId: null,
      });

      resetScrollForQuery(nextFilter, sortRef.current);
      pendingSyncQueryRef.current = nextQuery;
      router.push(`/${nextQuery}`, { scroll: true });
    },
    [openedMovieInAppRef, resetScrollForQuery, router]
  );

  return (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-2xl font-bold text-white shrink-0">🎬 Mi Catálogo ({filteredMovies.length})</h1>
            <ActiveFiltersSummary
              filter={filter}
              sort={sort}
              onChangeFilter={handleFilterChange}
              onChangeSort={handleSortChange}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-2 mt-8">
            {filteredMovies.map(movie => {
              const isCompleted = movie.trello.completed === true;

              return (
                <div
                  key={movie.trello.id}
                  onClick={() => handleSelectMovie(movie)} 
                  className="group relative aspect-[2/3] w-full bg-slate-900 rounded-md overflow-hidden border border-slate-800 hover:border-sky-500 transition-all duration-300 shadow-lg cursor-pointer"
                >
                  {/* completed status indicator */}
                  <div className="absolute top-2 right-2 z-20">
                    {isCompleted ? (
                      <div className="bg-emerald-500 text-white p-1 rounded-full shadow-lg border border-emerald-400/50 animate-in zoom-in duration-300">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    ) : (
                      <div className="bg-slate-800/80 backdrop-blur-sm text-slate-500 p-1 rounded-full border border-slate-700">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* poster image (It gets dark when hovering) */}
                  <MoviePoster
                    posterPath={movie.tmdb?.poster_path}
                    title={movie.tmdb?.title || movie.trello.title}
                    className="w-full h-full object-cover group-hover:opacity-30 transition-opacity duration-300"
                  />

                  {/* labels */}
                  <div className="absolute top-2 left-2 flex flex-wrap gap-1 z-10">
                    {!movie.tmdb?.title && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/90 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow">
                        Sin TMDB
                      </span>
                    )}
                    {movie.trello.labels?.map(tag => (
                      <Badge key={tag} type={tag as BadgeType}>{tag}</Badge>
                    ))}
                  </div>

                  {/* information Layer (Invisible by default, appears on hover) */}
                  <div className="absolute inset-0 p-3 flex flex-col justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-t from-black via-black/80 to-transparent">                
                    {/* title and year */}
                    <h4 className="text-[11px] font-bold text-white leading-tight mb-0.5">
                      {movie.tmdb?.title || movie.trello.title}
                    </h4>
                    
                    <div className="flex items-center gap-2 mb-2">
                      {movie.tmdb?.release_date?.year && (
                        <p className="text-[9px] text-sky-400 font-semibold">
                          {movie.tmdb.release_date.year}
                        </p>
                      )}
                      <span className={`text-[8px] font-black uppercase tracking-tighter ${isCompleted ? 'text-emerald-400' : 'text-slate-500'}`}>
                        • {isCompleted ? 'Completada' : 'Pendiente'}
                      </span>
                    </div>

                    {movie.trello.desc && (
                      <p className="text-[10px] text-sky-300 leading-snug line-clamp-2 mb-1.5">
                        {movie.trello.desc}
                      </p>
                    )}

                    {/* overview (Limited to 4 lines to prevent overflow) */}
                    <p className="text-[10px] text-slate-300 leading-relaxed line-clamp-3 mb-3 italic">
                      {movie.tmdb?.overview || "Sin sinopsis disponible."}
                    </p>
                    <span className="text-[9px] bg-sky-600 text-white text-center py-1 rounded font-bold">
                      Ver detalles
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <Suggestions 
            activeFilters={filter} 
            movies={movies}
          />

          <FilterComponent
            genres={moviesSummary.getGenres()}
            directors={moviesSummary.getDirectors()}
            actors={moviesSummary.getActors()}
            years={moviesSummary.getYears()}
            decades={moviesSummary.getDecades()}
            countries={moviesSummary.getCountries()}
            value={filter}
            onChange={handleFilterChange}
            onDrawerOpenChange={handleFilterDrawerOpenChange}
            onDrawerPopped={handleDrawerPopped}
          />
          <SortComponent
            currentSort={sort}
            onChange={handleSortChange}
            onDrawerOpenChange={handleSortDrawerOpenChange}
            onDrawerPopped={handleDrawerPopped}
          />

          {/* modal */}
          {selectedMovie && (
            <MovieDetails
              selectedMovie={selectedMovie}
              onClose={handleCloseMovie}
              onFilterSelect={handleApplyFilterFromMovie}
            />
          )}
        </>
  );
}
