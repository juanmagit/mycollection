import { ConfigStore } from "../../features/config/config-store";
import {
  TMDBCollectionDetails,
  TMDBCollectionSummary,
  TMDBMovie,
  TMDBMovieDetails,
  TMDBPerson,
} from "../../types/types";
import { FetchQueue } from "../queue";

export const getGenres = async (): Promise<{id: number, name: string}[]> => {
  const res = await FetchQueue.getInstance().fetch(`https://api.themoviedb.org/3/genre/movie/list?api_key=${ConfigStore.getInstance().getApiConfig().tmdbApiKey}&language=${ConfigStore.getInstance().getApiConfig().tmdbLanguage}`);
  const data = await res.json();

  return data.genres;
}

export const getGenresObject = async (): Promise<Record<number, string>> => {
  const genres = await getGenres();

  return genres.reduce((acc, genre) => {
    acc[genre.id] = genre.name;
    return acc;
  }, {});
};

export const getMovieData = async (title: string, year?: string): Promise<TMDBMovie> => {
  const config = ConfigStore.getInstance().getApiConfig();
  const yearParam = year ? `&year=${encodeURIComponent(year)}` : "";
  const res = await FetchQueue.getInstance().fetch(
    `https://api.themoviedb.org/3/search/movie?api_key=${config.tmdbApiKey}&query=${encodeURIComponent(title)}&language=${encodeURIComponent(config.tmdbLanguage)}${yearParam}`
  );
  const data = await res.json();
  const rawMovie = year
    ? (data.results?.find((movie: TMDBMovie) => movie.release_date?.startsWith(year)) ?? data.results?.[0])
    : data.results?.[0];

  if (!rawMovie) return null as any;
  return { ...rawMovie, id: String(rawMovie.id) };
};

const selectBestTrailerKey = (
  videos: any[] = [],
  tmdbLanguage?: string
): string | undefined => {
  const youtubeVideos = videos.filter((v) => v?.site === "YouTube" && v?.key);
  if (youtubeVideos.length === 0) return undefined;

  const preferredLang = tmdbLanguage
    ? tmdbLanguage.split("-")[0].toLowerCase()
    : "";

  const pickFrom = (candidates: any[]) => {
    if (candidates.length === 0) return undefined;

    if (preferredLang) {
      const preferred =
        candidates.find(
          (v) => v.iso_639_1?.toLowerCase() === preferredLang && v.official
        ) ||
        candidates.find((v) => v.iso_639_1?.toLowerCase() === preferredLang);
      if (preferred) return preferred.key;
    }

    const english =
      candidates.find((v) => v.iso_639_1?.toLowerCase() === "en" && v.official) ||
      candidates.find((v) => v.iso_639_1?.toLowerCase() === "en");
    if (english) return english.key;

    return candidates[0].key;
  };

  const trailers = youtubeVideos.filter((v) => v.type === "Trailer");
  const trailerKey = pickFrom(trailers);
  if (trailerKey) return trailerKey;

  const teasers = youtubeVideos.filter((v) => v.type === "Teaser");
  return pickFrom(teasers);
};

export const getMovieDetails = async (id: string): Promise<TMDBMovieDetails> => {
  const config = ConfigStore.getInstance().getApiConfig();
  const langParam = config.tmdbLanguage
    ? `&language=${encodeURIComponent(config.tmdbLanguage)}`
    : "";

  const preferredVideoLang = config.tmdbLanguage
    ? config.tmdbLanguage.split("-")[0].toLowerCase()
    : "";
  const videoLanguages = Array.from(
    new Set([preferredVideoLang, "en", "null"].filter(Boolean))
  ).join(",");

  const res = await FetchQueue.getInstance().fetch(
    `https://api.themoviedb.org/3/movie/${id}?api_key=${config.tmdbApiKey}${langParam}&append_to_response=credits,videos&include_video_language=${encodeURIComponent(videoLanguages)}`
  );
  const data = await res.json();

  const rawCollection = data.belongs_to_collection;
  const belongs_to_collection: TMDBCollectionSummary | null = rawCollection?.id
    ? {
        id: String(rawCollection.id),
        name: rawCollection.name || "",
        poster_path: rawCollection.poster_path ?? null,
        backdrop_path: rawCollection.backdrop_path ?? null,
      }
    : null;

  return {
    runtime: typeof data.runtime === 'number' ? data.runtime : (parseInt(data.runtime, 10) || 0),
    director: data.credits?.crew?.find((person: any) => person.job === "Director")?.name ?? "",
    cast: data.credits?.cast?.slice(0, 5).map((actor: any) => actor.name) ?? [],
    country_code: data.production_countries?.map((c: any) => c.iso_3166_1).filter(Boolean) ?? [],
    belongs_to_collection,
    videoKey: selectBestTrailerKey(data.videos?.results, config.tmdbLanguage),
  };
};

export const getMovieCollection = async (
  id: string
): Promise<TMDBCollectionSummary | null> => {
  const config = ConfigStore.getInstance().getApiConfig();
  const langParam = config.tmdbLanguage
    ? `&language=${encodeURIComponent(config.tmdbLanguage)}`
    : "";
  const res = await FetchQueue.getInstance().fetch(
    `https://api.themoviedb.org/3/movie/${id}?api_key=${config.tmdbApiKey}${langParam}`
  );
  if (!res.ok) {
    throw new Error(`TMDB error ${res.status}`);
  }
  const data = await res.json();
  const rawCollection = data.belongs_to_collection;

  return rawCollection?.id
    ? {
        id: String(rawCollection.id),
        name: rawCollection.name || "",
        poster_path: rawCollection.poster_path ?? null,
        backdrop_path: rawCollection.backdrop_path ?? null,
      }
    : null;
};

export const getCollectionDetails = async (
  collectionId: string
): Promise<TMDBCollectionDetails | null> => {
  const config = ConfigStore.getInstance().getApiConfig();
  const langParam = config.tmdbLanguage
    ? `&language=${encodeURIComponent(config.tmdbLanguage)}`
    : "";
  const res = await FetchQueue.getInstance().fetch(
    `https://api.themoviedb.org/3/collection/${collectionId}?api_key=${config.tmdbApiKey}${langParam}`
  );
  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  if (!data?.id) {
    return null;
  }

  return {
    id: String(data.id),
    name: data.name || "",
    overview: data.overview || "",
    poster_path: data.poster_path ?? null,
    backdrop_path: data.backdrop_path ?? null,
    parts: (data.parts || []).map((part: any) => ({
      id: String(part.id),
      title: part.title || part.original_title || "",
      original_title: part.original_title || "",
      overview: part.overview || "",
      poster_path: part.poster_path ?? null,
      backdrop_path: part.backdrop_path ?? null,
      release_date: part.release_date || "",
      vote_average: typeof part.vote_average === "number" ? part.vote_average : 0,
      vote_count: typeof part.vote_count === "number" ? part.vote_count : 0,
    })),
  };
};

export const getDiscoverMovies = async (extraQuery: string, page = 1): Promise<{ results: TMDBMovie[]; totalPages: number }> => {
  const res = await FetchQueue.getInstance().fetch(`https://api.themoviedb.org/3/discover/movie?api_key=${ConfigStore.getInstance().getApiConfig().tmdbApiKey}&language=${ConfigStore.getInstance().getApiConfig().tmdbLanguage}&sort_by=popularity.desc&vote_count.gte=100${extraQuery}&page=${page}`);
  const data = await res.json();

  const rawResults = data.results || [];
  const results = rawResults.map((movie: any) => ({ ...movie, id: String(movie.id) }));

  return {
    results,
    totalPages: data.total_pages || 1
  };
}

export const getPerson = async (actor: string, director: string): Promise<TMDBPerson[]> => {
  const res = await FetchQueue.getInstance().fetch(`https://api.themoviedb.org/3/search/person?query=${actor || director}&api_key=${ConfigStore.getInstance().getApiConfig().tmdbApiKey}`);
  const data = await res.json();

  return data.results;
};