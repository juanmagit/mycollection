import {
  Movie,
  TMDBCollectionDetails,
  TMDBCollectionSummary,
} from "../../types/types";
import { normalizeText } from "../../utils";

export type SagaStatusFilter = "all" | "incomplete" | "complete" | "upcoming";
export type SagaSortOption =
  | "almost-complete"
  | "most-owned"
  | "most-missing"
  | "name-asc";

export interface SagaPartItem {
  tmdbId: string;
  title: string;
  originalTitle: string;
  releaseDate: string;
  year: number | null;
  posterPath: string | null;
  voteAverage: number;
  isOwned: boolean;
  isUpcoming: boolean;
  ownedMovie?: Movie;
}

export interface SagaGroup {
  id: string;
  name: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  parts: SagaPartItem[];
  ownedCount: number;
  ownedReleasedCount: number;
  totalReleasedCount: number;
  missingReleasedCount: number;
  upcomingCount: number;
  watchedOwnedCount: number;
  completionPercentage: number;
  isComplete: boolean;
  hasDetails: boolean;
}

export interface SagasSummaryMetrics {
  totalSagas: number;
  completeCount: number;
  incompleteCount: number;
  totalMissingMovies: number;
  sagasWithUpcomingCount: number;
  totalUpcomingMovies: number;
  totalOwnedInSagas: number;
}

const getTodayIsoDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseYear = (releaseDate?: string): number | null => {
  if (!releaseDate) return null;
  const yearStr = releaseDate.split("-")[0];
  const parsed = parseInt(yearStr, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const isReleaseUpcoming = (
  releaseDate: string | undefined,
  todayIso: string
): boolean => {
  if (!releaseDate || releaseDate.trim() === "") return true;
  return releaseDate > todayIso;
};

const sortPartsChronologically = (parts: SagaPartItem[]): SagaPartItem[] => {
  return [...parts].sort((a, b) => {
    const hasDateA = Boolean(a.releaseDate);
    const hasDateB = Boolean(b.releaseDate);
    if (hasDateA && hasDateB) {
      const cmp = a.releaseDate.localeCompare(b.releaseDate);
      if (cmp !== 0) return cmp;
    } else if (hasDateA) {
      return -1;
    } else if (hasDateB) {
      return 1;
    }
    return normalizeText(a.title).localeCompare(normalizeText(b.title));
  });
};

export const getMoviesNeedingCollectionScan = (movies: Movie[]): Movie[] => {
  return movies.filter(
    (m) => Boolean(m.tmdb?.id) && m.tmdb.collection === undefined
  );
};

export const getUniqueCollectionIds = (movies: Movie[]): string[] => {
  const ids = new Set<string>();
  for (const movie of movies) {
    if (movie.tmdb?.collection?.id) {
      ids.add(String(movie.tmdb.collection.id));
    }
  }
  return Array.from(ids);
};

export const getMissingCollectionIds = (
  movies: Movie[],
  collections: Record<string, TMDBCollectionDetails>
): string[] => {
  return getUniqueCollectionIds(movies).filter((id) => !collections[id]);
};

export const buildSagaGroups = (
  movies: Movie[],
  collections: Record<string, TMDBCollectionDetails>
): SagaGroup[] => {
  const todayIso = getTodayIsoDate();

  const ownedByTmdbId = new Map<string, Movie>();
  const summaryByCollectionId = new Map<string, TMDBCollectionSummary>();
  const ownedMoviesByCollectionId = new Map<string, Movie[]>();

  for (const movie of movies) {
    const tmdbId = movie.tmdb?.id ? String(movie.tmdb.id) : null;
    if (tmdbId) {
      ownedByTmdbId.set(tmdbId, movie);
    }

    const col = movie.tmdb?.collection;
    if (col?.id) {
      const colId = String(col.id);
      if (!summaryByCollectionId.has(colId)) {
        summaryByCollectionId.set(colId, col);
      }
      const list = ownedMoviesByCollectionId.get(colId) ?? [];
      list.push(movie);
      ownedMoviesByCollectionId.set(colId, list);
    }
  }

  const sagas: SagaGroup[] = [];

  for (const [colId, summary] of summaryByCollectionId.entries()) {
    const cached = collections[colId];
    const ownedInSaga = ownedMoviesByCollectionId.get(colId) ?? [];

    const partsMap = new Map<string, SagaPartItem>();

    if (cached && cached.parts?.length > 0) {
      for (const part of cached.parts) {
        const partId = String(part.id);
        const ownedMovie = ownedByTmdbId.get(partId);
        const releaseDate = part.release_date || ownedMovie?.tmdb?.release_date?.raw || "";
        const isOwned = Boolean(ownedMovie);
        // If the user already owns it physically, never classify it as upcoming
        const isUpcoming = isOwned ? false : isReleaseUpcoming(releaseDate, todayIso);

        partsMap.set(partId, {
          tmdbId: partId,
          title: ownedMovie?.tmdb?.title || part.title || part.original_title,
          originalTitle: part.original_title || ownedMovie?.tmdb?.original_title || "",
          releaseDate,
          year: parseYear(releaseDate) ?? ownedMovie?.tmdb?.release_date?.year ?? null,
          posterPath: ownedMovie?.tmdb?.poster_path || part.poster_path || null,
          voteAverage: ownedMovie?.tmdb?.vote_average ?? part.vote_average ?? 0,
          isOwned,
          isUpcoming,
          ownedMovie,
        });
      }
    }

    // Ensure every owned movie tagged with this collection is always present
    for (const movie of ownedInSaga) {
      const movieTmdbId = String(movie.tmdb.id);
      if (!partsMap.has(movieTmdbId)) {
        const releaseDate = movie.tmdb.release_date?.raw || "";
        partsMap.set(movieTmdbId, {
          tmdbId: movieTmdbId,
          title: movie.tmdb.title || movie.trello.title,
          originalTitle: movie.tmdb.original_title || "",
          releaseDate,
          year: movie.tmdb.release_date?.year ?? parseYear(releaseDate),
          posterPath: movie.tmdb.poster_path || null,
          voteAverage: movie.tmdb.vote_average ?? 0,
          isOwned: true,
          isUpcoming: false,
          ownedMovie: movie,
        });
      }
    }

    const parts = sortPartsChronologically(Array.from(partsMap.values()));

    const ownedParts = parts.filter((p) => p.isOwned);
    const releasedParts = parts.filter((p) => !p.isUpcoming);
    const ownedReleasedParts = releasedParts.filter((p) => p.isOwned);
    const upcomingParts = parts.filter((p) => p.isUpcoming);
    const watchedOwnedCount = ownedParts.filter(
      (p) => p.ownedMovie?.trello?.completed === true
    ).length;

    const totalReleasedCount = releasedParts.length;
    const ownedReleasedCount = ownedReleasedParts.length;
    const missingReleasedCount = Math.max(
      0,
      totalReleasedCount - ownedReleasedCount
    );
    const completionPercentage =
      totalReleasedCount > 0
        ? Math.round((ownedReleasedCount / totalReleasedCount) * 100)
        : 100;

    const hasDetails = Boolean(cached && cached.parts?.length > 0);
    const isComplete = hasDetails && missingReleasedCount === 0 && totalReleasedCount > 0;

    sagas.push({
      id: colId,
      name: cached?.name || summary.name,
      overview: cached?.overview || "",
      posterPath: cached?.poster_path ?? summary.poster_path ?? null,
      backdropPath:
        cached?.backdrop_path ??
        summary.backdrop_path ??
        ownedInSaga[0]?.tmdb?.backdrop_path ??
        null,
      parts,
      ownedCount: ownedParts.length,
      ownedReleasedCount,
      totalReleasedCount,
      missingReleasedCount,
      upcomingCount: upcomingParts.length,
      watchedOwnedCount,
      completionPercentage,
      isComplete,
      hasDetails,
    });
  }

  return sagas;
};

export const computeSagasSummary = (sagas: SagaGroup[]): SagasSummaryMetrics => {
  let completeCount = 0;
  let incompleteCount = 0;
  let totalMissingMovies = 0;
  let sagasWithUpcomingCount = 0;
  let totalUpcomingMovies = 0;
  let totalOwnedInSagas = 0;

  for (const saga of sagas) {
    totalOwnedInSagas += saga.ownedCount;
    if (saga.hasDetails) {
      if (saga.isComplete) {
        completeCount++;
      } else if (saga.missingReleasedCount > 0) {
        incompleteCount++;
        totalMissingMovies += saga.missingReleasedCount;
      }
    }
    if (saga.upcomingCount > 0) {
      sagasWithUpcomingCount++;
      totalUpcomingMovies += saga.upcomingCount;
    }
  }

  return {
    totalSagas: sagas.length,
    completeCount,
    incompleteCount,
    totalMissingMovies,
    sagasWithUpcomingCount,
    totalUpcomingMovies,
    totalOwnedInSagas,
  };
};

export const filterAndSortSagas = (
  sagas: SagaGroup[],
  options: {
    statusFilter: SagaStatusFilter;
    query: string;
    sort: SagaSortOption;
  }
): SagaGroup[] => {
  const { statusFilter, query, sort } = options;
  const normQuery = normalizeText(query.trim());

  const filtered = sagas.filter((saga) => {
    if (statusFilter === "incomplete") {
      if (!saga.hasDetails || saga.missingReleasedCount === 0) return false;
    } else if (statusFilter === "complete") {
      if (!saga.isComplete) return false;
    } else if (statusFilter === "upcoming") {
      if (saga.upcomingCount === 0) return false;
    }

    if (normQuery) {
      const nameMatch = normalizeText(saga.name).includes(normQuery);
      const partMatch = saga.parts.some(
        (p) =>
          normalizeText(p.title).includes(normQuery) ||
          normalizeText(p.originalTitle).includes(normQuery)
      );
      if (!nameMatch && !partMatch) return false;
    }

    return true;
  });

  const sorted = [...filtered];

  switch (sort) {
    case "almost-complete":
      sorted.sort((a, b) => {
        const aIncomplete = a.hasDetails && a.missingReleasedCount > 0;
        const bIncomplete = b.hasDetails && b.missingReleasedCount > 0;
        if (aIncomplete !== bIncomplete) return aIncomplete ? -1 : 1;

        if (aIncomplete && bIncomplete) {
          if (a.missingReleasedCount !== b.missingReleasedCount) {
            return a.missingReleasedCount - b.missingReleasedCount;
          }
          if (b.completionPercentage !== a.completionPercentage) {
            return b.completionPercentage - a.completionPercentage;
          }
        }

        if (b.ownedCount !== a.ownedCount) return b.ownedCount - a.ownedCount;
        return normalizeText(a.name).localeCompare(normalizeText(b.name));
      });
      break;

    case "most-owned":
      sorted.sort((a, b) => {
        if (b.ownedCount !== a.ownedCount) return b.ownedCount - a.ownedCount;
        return normalizeText(a.name).localeCompare(normalizeText(b.name));
      });
      break;

    case "most-missing":
      sorted.sort((a, b) => {
        if (b.missingReleasedCount !== a.missingReleasedCount) {
          return b.missingReleasedCount - a.missingReleasedCount;
        }
        if (b.ownedCount !== a.ownedCount) return b.ownedCount - a.ownedCount;
        return normalizeText(a.name).localeCompare(normalizeText(b.name));
      });
      break;

    case "name-asc":
    default:
      sorted.sort((a, b) =>
        normalizeText(a.name).localeCompare(normalizeText(b.name))
      );
      break;
  }

  return sorted;
};
