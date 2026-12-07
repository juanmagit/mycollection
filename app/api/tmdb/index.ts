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
  const res = await FetchQueue.getInstance().fetch(
    `https://api.themoviedb.org/3/search/movie?api_key=${ConfigStore.getInstance().getApiConfig().tmdbApiKey}&query=${encodeURIComponent(title)}&language=${ConfigStore.getInstance().getApiConfig().tmdbLanguage}`
  );
  const data = await res.json();
  const rawMovie = year
    ? data.results?.find((movie: TMDBMovie) => movie.release_date?.includes(year))
    : data.results?.[0];

  if (!rawMovie) return null as any;
  return { ...rawMovie, id: String(rawMovie.id) };
};

export const getMovieDetails = async (id: string): Promise<TMDBMovieDetails> => {
  const config = ConfigStore.getInstance().getApiConfig();
  const langParam = config.tmdbLanguage
    ? `&language=${encodeURIComponent(config.tmdbLanguage)}`
    : "";
  const res = await FetchQueue.getInstance().fetch(
    `https://api.themoviedb.org/3/movie/${id}?api_key=${config.tmdbApiKey}${langParam}&append_to_response=credits`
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
    director: data.credits?.crew?.find((person: any) => person.job === "Director")?.name,
    cast: data.credits?.cast?.slice(0, 5).map((actor: any) => actor.name),
    country_code: data.production_countries?.map(c => c.iso_3166_1) ?? [],
    belongs_to_collection,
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

export const getTrailerKey = async (id: string): Promise<string> => {
  const res = await FetchQueue.getInstance().fetch(`https://api.themoviedb.org/3/movie/${id}/videos?api_key=${ConfigStore.getInstance().getApiConfig().tmdbApiKey}`)
  const data = await res.json();

  const trailer = data.results?.find((v: any) => v.type === "Trailer" && v.site === "YouTube");
  if (trailer) {
    return trailer.key;
  }
}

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