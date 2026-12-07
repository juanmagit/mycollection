"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ApiConfig, Movie, TMDBCollectionDetails } from "../types/types";
import { MoviesSummary } from "../utils/movies-summary";
import { ConfigStore } from "../features/config/config-store";

const SCROLL_STORAGE_PREFIX = "mycollection_scroll:";
const LAST_CATALOG_HREF_KEY = "mycollection_last_catalog_href";
const COLLECTIONS_STORAGE_KEY = "my_collections";

interface CollectionContextValue {
  movies: Movie[];
  setMovies: (movies: Movie[]) => void;
  collections: Record<string, TMDBCollectionDetails>;
  setCollections: (collections: Record<string, TMDBCollectionDetails>) => void;
  moviesSummary: MoviesSummary;
  isReady: boolean;
  lastCatalogHref: string;
  setLastCatalogHref: (href: string) => void;
  saveCatalogScroll: (key: string, scrollY: number) => void;
  getCatalogScroll: (key: string) => number | null;
  openedMovieInAppRef: React.MutableRefObject<boolean>;
}

const CollectionContext = createContext<CollectionContextValue | null>(null);

const DEFAULT_CONFIG: ApiConfig = {
  trelloKey: "",
  trelloToken: "",
  trelloBoardId: "",
  trelloListName: "",
  tmdbApiKey: "",
  tmdbLanguage: "",
};

export function CollectionProvider({ children }: { children: React.ReactNode }) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [collections, setCollectionsState] = useState<
    Record<string, TMDBCollectionDetails>
  >({});
  const [isReady, setIsReady] = useState(false);
  const [lastCatalogHref, setLastCatalogHrefState] = useState<string>("/");

  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const openedMovieInAppRef = useRef<boolean>(false);

  useEffect(() => {
    const localMovies = localStorage.getItem("my_movies");
    const localConfig = localStorage.getItem("config");
    const localCollections = localStorage.getItem(COLLECTIONS_STORAGE_KEY);

    try {
      setMovies(localMovies ? JSON.parse(localMovies) || [] : []);
    } catch (error) {
      alert("The movies database is corrupt: " + error);
      setMovies([]);
    }

    try {
      setCollectionsState(
        localCollections ? JSON.parse(localCollections) || {} : {}
      );
    } catch {
      setCollectionsState({});
    }

    try {
      const parsedConfig = localConfig ? JSON.parse(localConfig) : null;
      ConfigStore.getInstance().setApiConfig(parsedConfig ?? DEFAULT_CONFIG);
    } catch {
      ConfigStore.getInstance().setApiConfig(DEFAULT_CONFIG);
    }

    try {
      const savedHref = sessionStorage.getItem(LAST_CATALOG_HREF_KEY);
      if (savedHref && savedHref.startsWith("/")) {
        setLastCatalogHrefState(savedHref);
      }
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    }

    setIsReady(true);
  }, []);

  const setCollections = useCallback(
    (nextCollections: Record<string, TMDBCollectionDetails>) => {
      setCollectionsState(nextCollections);
      try {
        localStorage.setItem(
          COLLECTIONS_STORAGE_KEY,
          JSON.stringify(nextCollections)
        );
      } catch {
        // ignore storage errors
      }
    },
    []
  );

  const moviesSummary = useMemo(() => new MoviesSummary(movies), [movies]);

  const setLastCatalogHref = useCallback((href: string) => {
    setLastCatalogHrefState(href);
    try {
      sessionStorage.setItem(LAST_CATALOG_HREF_KEY, href);
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveCatalogScroll = useCallback((key: string, scrollY: number) => {
    scrollPositionsRef.current.set(key, scrollY);
    try {
      sessionStorage.setItem(`${SCROLL_STORAGE_PREFIX}${key}`, String(scrollY));
    } catch {
      // ignore storage errors
    }
  }, []);

  const getCatalogScroll = useCallback((key: string): number | null => {
    const inMemory = scrollPositionsRef.current.get(key);
    if (typeof inMemory === "number") {
      return inMemory;
    }
    try {
      const stored = sessionStorage.getItem(`${SCROLL_STORAGE_PREFIX}${key}`);
      if (stored !== null) {
        const parsed = parseFloat(stored);
        if (!Number.isNaN(parsed)) {
          scrollPositionsRef.current.set(key, parsed);
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return null;
  }, []);

  const value = useMemo<CollectionContextValue>(
    () => ({
      movies,
      setMovies,
      collections,
      setCollections,
      moviesSummary,
      isReady,
      lastCatalogHref,
      setLastCatalogHref,
      saveCatalogScroll,
      getCatalogScroll,
      openedMovieInAppRef,
    }),
    [
      movies,
      collections,
      setCollections,
      moviesSummary,
      isReady,
      lastCatalogHref,
      setLastCatalogHref,
      saveCatalogScroll,
      getCatalogScroll,
    ]
  );

  return (
    <CollectionContext.Provider value={value}>
      {children}
    </CollectionContext.Provider>
  );
}

export function useCollection() {
  const context = useContext(CollectionContext);
  if (!context) {
    throw new Error("useCollection must be used within a CollectionProvider");
  }
  return context;
}
