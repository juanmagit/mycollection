export interface ApiConfig {
  trelloKey: string;
  trelloToken: string;
  trelloBoardId: string;
  trelloListName: string;
  tmdbApiKey: string;
  tmdbLanguage: string;
}

export interface TrelloListEntry {
  id: string;
  name: string;
}

export interface TrelloCard {
  id: string;
  name: string;
  desc: string;
  shortUrl: string;
  labels: TrelloLabel[];
  dueComplete: boolean;
}

export interface TrelloLabel {
  id: string;
  name: string;
};

export interface TMDBMovie {
  id: string;
  adult: boolean;
  backdrop_path: string;
  genre_ids: number[];
  original_language: string;
  original_title: string;
  overview: string;
  popularity: number;
  poster_path: string;
  release_date: string;
  title: string;
  video: boolean;
  vote_average: number;
  vote_count: number;
  runtime: number;
}

export interface TMDBCollectionSummary {
  id: string;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
}

export interface TMDBCollectionPart {
  id: string;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
}

export interface TMDBCollectionDetails {
  id: string;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  parts: TMDBCollectionPart[];
}

export interface TMDBMovieDetails {
  runtime: number;
  director: string;
  cast: string[];
  country_code: string[];
  belongs_to_collection: TMDBCollectionSummary | null;
  videoKey?: string;
}

export interface TMDBPerson {
  id: number;
  adult: boolean;
  gender: number;
  known_for: TMDBMovie[];
  known_for_department: string;
  name: string;
  original_name: string;
  popularity: number;
  profile_path: string;
}

export interface Movie {
  trello: {
    id: string;
    title: string;
    year?: string | null;
    desc: string;
    url: string;
    labels: string[];
    completed: boolean;
    location?: {
      shelf: number;
      row: number;
      column: number;
      raw: string;
    };
  },
  tmdb: {
    id: string;
    title: string;
    original_title: string;
    formato?: string;
    overview: string;
    poster_path: string;
    backdrop_path: string;
    genres: string[];
    vote_average: number;
    release_date: {
      year: number | null;
      month: number | null;
      day: number | null;
      decade: number | null;
      raw: string;
    };
    videoKey: string;
    runtime: number;
    director: string;
    cast: string[];
    country_code: string[];
    adult: boolean;
    original_language: string;
    popularity: number;
    video: boolean;
    vote_count: number;
    collection?: TMDBCollectionSummary | null;
  },
}

export interface Filter {
  quality: string;
  title: string;
  showCompleted: boolean | null;
  showBroken: boolean;
  genre: string;
  director: string;
  actor: string;
  year?: string;
  decade?: string;
  country?: string;
  minRuntime?: number | null;
  maxRuntime?: number | null;
}