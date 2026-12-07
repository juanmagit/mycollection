import { Filter, Movie } from "../../types/types";
import { EMPTY_FILTER } from "../../utils/url-state";

export type StatsScope = "all" | "watched" | "pending" | "4k";

export interface RankedStatItem {
  name: string;
  count: number;
  watchedCount: number;
  percentage: number;
  avgRating?: number;
}

export interface DecadeStatItem {
  decade: string;
  label: string;
  count: number;
  watchedCount: number;
  percentage: number;
}

export interface CountryStatItem {
  code: string;
  name: string;
  count: number;
  percentage: number;
}

export interface RuntimeBucketStat {
  id: string;
  label: string;
  sublabel: string;
  count: number;
  percentage: number;
  minRuntime: number | null;
  maxRuntime: number | null;
}

export interface ShelfStatItem {
  shelf: number;
  movieCount: number;
  occupiedSlots: number;
  totalSlots: number;
  percentage: number;
}

export interface FavoriteYearStat {
  year: string;
  count: number;
}

export interface CollectionStats {
  totalMovies: number;
  watchedCount: number;
  pendingCount: number;
  watchedPercentage: number;
  totalRuntimeMinutes: number;
  watchedRuntimeMinutes: number;
  pendingRuntimeMinutes: number;
  averageRuntimeMinutes: number;
  moviesWithRuntimeCount: number;
  averageRating: number;
  moviesWithRatingCount: number;
  brokenCount: number;
  quality: {
    uhd4k: number;
    fullHd: number;
    other: number;
    uhd4kPercentage: number;
    fullHdPercentage: number;
    otherPercentage: number;
  };
  decades: DecadeStatItem[];
  genres: RankedStatItem[];
  directors: RankedStatItem[];
  actors: RankedStatItem[];
  countries: CountryStatItem[];
  runtimeBuckets: RuntimeBucketStat[];
  shelves: ShelfStatItem[];
  locatedCount: number;
  unlocatedCount: number;
  records: {
    oldest: Movie | null;
    newest: Movie | null;
    longest: Movie | null;
    shortest: Movie | null;
    highestRated: Movie | null;
    favoriteYear: FavoriteYearStat | null;
  };
}

const SLOTS_PER_SHELF = 27; // 9 rows x 3 columns

const hasQualityLabel = (movie: Movie, target: string): boolean => {
  const lowerTarget = target.toLowerCase();
  return Boolean(
    movie.trello?.labels?.some((label) =>
      label.toLowerCase().includes(lowerTarget)
    )
  );
};

export const filterMoviesByScope = (
  movies: Movie[],
  scope: StatsScope
): Movie[] => {
  switch (scope) {
    case "watched":
      return movies.filter((m) => m.trello?.completed === true);
    case "pending":
      return movies.filter((m) => m.trello?.completed === false);
    case "4k":
      return movies.filter((m) => hasQualityLabel(m, "4k"));
    case "all":
    default:
      return movies;
  }
};

export const getScopeBaseFilter = (scope: StatsScope): Filter => {
  switch (scope) {
    case "watched":
      return { ...EMPTY_FILTER, showCompleted: true };
    case "pending":
      return { ...EMPTY_FILTER, showCompleted: false };
    case "4k":
      return { ...EMPTY_FILTER, quality: "4K" };
    case "all":
    default:
      return { ...EMPTY_FILTER };
  }
};

export const formatDurationHours = (totalMinutes: number): string => {
  if (!totalMinutes || totalMinutes <= 0) return "0 h";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
};

export const formatDurationDays = (totalMinutes: number): string => {
  if (!totalMinutes || totalMinutes <= 0) return "0 días";
  const days = totalMinutes / (60 * 24);
  if (days < 1) {
    return `${(totalMinutes / 60).toFixed(1).replace(".", ",")} horas`;
  }
  return `${days.toFixed(1).replace(".", ",")} días seguidos`;
};

let regionDisplayNames: Intl.DisplayNames | null = null;

const getCountryName = (code: string): string => {
  const upper = code.toUpperCase();
  try {
    if (!regionDisplayNames && typeof Intl !== "undefined" && Intl.DisplayNames) {
      regionDisplayNames = new Intl.DisplayNames(["es"], { type: "region" });
    }
    return regionDisplayNames?.of(upper) ?? upper;
  } catch {
    return upper;
  }
};

export const computeCollectionStats = (movies: Movie[]): CollectionStats => {
  const totalMovies = movies.length;

  let watchedCount = 0;
  let totalRuntimeMinutes = 0;
  let watchedRuntimeMinutes = 0;
  let pendingRuntimeMinutes = 0;
  let moviesWithRuntimeCount = 0;

  let ratingSum = 0;
  let moviesWithRatingCount = 0;
  let brokenCount = 0;

  let uhd4k = 0;
  let fullHd = 0;
  let otherQuality = 0;

  let locatedCount = 0;

  const decadeMap = new Map<string, { count: number; watchedCount: number }>();
  const yearCountMap = new Map<number, number>();
  const genreMap = new Map<string, { count: number; watchedCount: number }>();
  const directorMap = new Map<
    string,
    { count: number; watchedCount: number; ratingSum: number; ratingCount: number }
  >();
  const actorMap = new Map<string, { count: number; watchedCount: number }>();
  const countryMap = new Map<string, number>();
  const shelfMap = new Map<number, { movieCount: number; slots: Set<string> }>();

  let shortBucket = 0;
  let mediumBucket = 0;
  let longBucket = 0;
  let epicBucket = 0;

  let oldest: Movie | null = null;
  let newest: Movie | null = null;
  let longest: Movie | null = null;
  let shortest: Movie | null = null;
  let highestRated: Movie | null = null;

  for (const movie of movies) {
    const isWatched = movie.trello?.completed === true;
    if (isWatched) {
      watchedCount++;
    }

    if (!movie.tmdb?.title) {
      brokenCount++;
    }

    // Quality
    const is4k = hasQualityLabel(movie, "4k");
    const isFullHd = !is4k && hasQualityLabel(movie, "fullhd");
    if (is4k) {
      uhd4k++;
    } else if (isFullHd) {
      fullHd++;
    } else {
      otherQuality++;
    }

    // Runtime
    const runtime = movie.tmdb?.runtime;
    if (typeof runtime === "number" && !Number.isNaN(runtime) && runtime > 0) {
      moviesWithRuntimeCount++;
      totalRuntimeMinutes += runtime;
      if (isWatched) {
        watchedRuntimeMinutes += runtime;
      } else {
        pendingRuntimeMinutes += runtime;
      }

      if (runtime <= 90) {
        shortBucket++;
      } else if (runtime <= 120) {
        mediumBucket++;
      } else if (runtime <= 150) {
        longBucket++;
      } else {
        epicBucket++;
      }

      if (!longest || runtime > (longest.tmdb?.runtime ?? 0)) {
        longest = movie;
      }
      if (!shortest || runtime < (shortest.tmdb?.runtime ?? Infinity)) {
        shortest = movie;
      }
    }

    // Rating
    const rating = movie.tmdb?.vote_average;
    if (typeof rating === "number" && !Number.isNaN(rating) && rating > 0) {
      ratingSum += rating;
      moviesWithRatingCount++;

      if (!highestRated) {
        highestRated = movie;
      } else {
        const bestRating = highestRated.tmdb?.vote_average ?? 0;
        const bestVotes = highestRated.tmdb?.vote_count ?? 0;
        const currentVotes = movie.tmdb?.vote_count ?? 0;
        if (
          rating > bestRating ||
          (rating === bestRating && currentVotes > bestVotes)
        ) {
          highestRated = movie;
        }
      }
    }

    // Year & Decade
    const year = movie.tmdb?.release_date?.year;
    if (typeof year === "number" && !Number.isNaN(year) && year > 0) {
      yearCountMap.set(year, (yearCountMap.get(year) ?? 0) + 1);

      if (!oldest || year < (oldest.tmdb?.release_date?.year ?? Infinity)) {
        oldest = movie;
      }
      if (!newest || year > (newest.tmdb?.release_date?.year ?? -Infinity)) {
        newest = movie;
      }
    }

    const decade = movie.tmdb?.release_date?.decade;
    if (typeof decade === "number" && !Number.isNaN(decade) && decade > 0) {
      const decKey = String(decade);
      const entry = decadeMap.get(decKey) ?? { count: 0, watchedCount: 0 };
      entry.count++;
      if (isWatched) entry.watchedCount++;
      decadeMap.set(decKey, entry);
    }

    // Genres
    const genres = movie.tmdb?.genres ?? [];
    for (const genre of genres) {
      if (!genre) continue;
      const entry = genreMap.get(genre) ?? { count: 0, watchedCount: 0 };
      entry.count++;
      if (isWatched) entry.watchedCount++;
      genreMap.set(genre, entry);
    }

    // Director
    const director = movie.tmdb?.director;
    if (director) {
      const entry = directorMap.get(director) ?? {
        count: 0,
        watchedCount: 0,
        ratingSum: 0,
        ratingCount: 0,
      };
      entry.count++;
      if (isWatched) entry.watchedCount++;
      if (typeof rating === "number" && !Number.isNaN(rating) && rating > 0) {
        entry.ratingSum += rating;
        entry.ratingCount++;
      }
      directorMap.set(director, entry);
    }

    // Cast
    const cast = movie.tmdb?.cast ?? [];
    const seenActorsInMovie = new Set<string>();
    for (const actor of cast) {
      if (!actor || seenActorsInMovie.has(actor)) continue;
      seenActorsInMovie.add(actor);
      const entry = actorMap.get(actor) ?? { count: 0, watchedCount: 0 };
      entry.count++;
      if (isWatched) entry.watchedCount++;
      actorMap.set(actor, entry);
    }

    // Countries
    const countries = movie.tmdb?.country_code ?? [];
    const seenCountriesInMovie = new Set<string>();
    for (const code of countries) {
      if (!code) continue;
      const normCode = code.toUpperCase();
      if (seenCountriesInMovie.has(normCode)) continue;
      seenCountriesInMovie.add(normCode);
      countryMap.set(normCode, (countryMap.get(normCode) ?? 0) + 1);
    }

    // Shelf Location
    const loc = movie.trello?.location;
    if (loc && typeof loc.shelf === "number") {
      locatedCount++;
      const entry = shelfMap.get(loc.shelf) ?? {
        movieCount: 0,
        slots: new Set<string>(),
      };
      entry.movieCount++;
      entry.slots.add(`${loc.row}-${loc.column}`);
      shelfMap.set(loc.shelf, entry);
    }
  }

  const pendingCount = totalMovies - watchedCount;
  const pct = (part: number, whole: number) =>
    whole > 0 ? Math.round((part / whole) * 100) : 0;

  // Favorite year
  let favoriteYear: FavoriteYearStat | null = null;
  for (const [year, count] of yearCountMap.entries()) {
    if (
      !favoriteYear ||
      count > favoriteYear.count ||
      (count === favoriteYear.count && year > parseInt(favoriteYear.year, 10))
    ) {
      favoriteYear = { year: String(year), count };
    }
  }

  const decades: DecadeStatItem[] = Array.from(decadeMap.entries())
    .sort(([a], [b]) => parseInt(a, 10) - parseInt(b, 10))
    .map(([decade, data]) => ({
      decade,
      label: decade.length >= 4 ? `${decade.substring(2)}s` : `${decade}s`,
      count: data.count,
      watchedCount: data.watchedCount,
      percentage: pct(data.count, totalMovies),
    }));

  const genres: RankedStatItem[] = Array.from(genreMap.entries())
    .sort(([nameA, a], [nameB, b]) =>
      b.count !== a.count ? b.count - a.count : nameA.localeCompare(nameB)
    )
    .map(([name, data]) => ({
      name,
      count: data.count,
      watchedCount: data.watchedCount,
      percentage: pct(data.count, totalMovies),
    }));

  const directors: RankedStatItem[] = Array.from(directorMap.entries())
    .map(([name, data]) => ({
      name,
      count: data.count,
      watchedCount: data.watchedCount,
      percentage: pct(data.count, totalMovies),
      avgRating:
        data.ratingCount > 0 ? data.ratingSum / data.ratingCount : undefined,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return (b.avgRating ?? 0) - (a.avgRating ?? 0);
    });

  const actors: RankedStatItem[] = Array.from(actorMap.entries())
    .sort(([nameA, a], [nameB, b]) =>
      b.count !== a.count ? b.count - a.count : nameA.localeCompare(nameB)
    )
    .map(([name, data]) => ({
      name,
      count: data.count,
      watchedCount: data.watchedCount,
      percentage: pct(data.count, totalMovies),
    }));

  const countries: CountryStatItem[] = Array.from(countryMap.entries())
    .sort(([codeA, a], [codeB, b]) =>
      b !== a ? b - a : codeA.localeCompare(codeB)
    )
    .map(([code, count]) => ({
      code,
      name: getCountryName(code),
      count,
      percentage: pct(count, totalMovies),
    }));

  const runtimeBuckets: RuntimeBucketStat[] = [
    {
      id: "short",
      label: "Cortas",
      sublabel: "≤ 90 min",
      count: shortBucket,
      percentage: pct(shortBucket, moviesWithRuntimeCount),
      minRuntime: null,
      maxRuntime: 90,
    },
    {
      id: "medium",
      label: "Media",
      sublabel: "91 – 120 min",
      count: mediumBucket,
      percentage: pct(mediumBucket, moviesWithRuntimeCount),
      minRuntime: 91,
      maxRuntime: 120,
    },
    {
      id: "long",
      label: "Largas",
      sublabel: "121 – 150 min",
      count: longBucket,
      percentage: pct(longBucket, moviesWithRuntimeCount),
      minRuntime: 121,
      maxRuntime: 150,
    },
    {
      id: "epic",
      label: "Épicas",
      sublabel: "> 150 min",
      count: epicBucket,
      percentage: pct(epicBucket, moviesWithRuntimeCount),
      minRuntime: 151,
      maxRuntime: null,
    },
  ];

  const shelves: ShelfStatItem[] = Array.from(shelfMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([shelf, data]) => ({
      shelf,
      movieCount: data.movieCount,
      occupiedSlots: data.slots.size,
      totalSlots: SLOTS_PER_SHELF,
      percentage: pct(data.slots.size, SLOTS_PER_SHELF),
    }));

  return {
    totalMovies,
    watchedCount,
    pendingCount,
    watchedPercentage: pct(watchedCount, totalMovies),
    totalRuntimeMinutes,
    watchedRuntimeMinutes,
    pendingRuntimeMinutes,
    averageRuntimeMinutes:
      moviesWithRuntimeCount > 0
        ? Math.round(totalRuntimeMinutes / moviesWithRuntimeCount)
        : 0,
    moviesWithRuntimeCount,
    averageRating:
      moviesWithRatingCount > 0 ? ratingSum / moviesWithRatingCount : 0,
    moviesWithRatingCount,
    brokenCount,
    quality: {
      uhd4k,
      fullHd,
      other: otherQuality,
      uhd4kPercentage: pct(uhd4k, totalMovies),
      fullHdPercentage: pct(fullHd, totalMovies),
      otherPercentage: pct(otherQuality, totalMovies),
    },
    decades,
    genres,
    directors,
    actors,
    countries,
    runtimeBuckets,
    shelves,
    locatedCount,
    unlocatedCount: totalMovies - locatedCount,
    records: {
      oldest,
      newest,
      longest,
      shortest,
      highestRated,
      favoriteYear,
    },
  };
};
