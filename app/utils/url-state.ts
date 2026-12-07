import { SortOption } from "../features/sort";
import { Filter } from "../types/types";

export const EMPTY_FILTER: Filter = {
  quality: null,
  title: "",
  showCompleted: null,
  showBroken: false,
  genre: null,
  director: null,
  actor: null,
  year: null,
  decade: null,
  country: null,
  minRuntime: null,
  maxRuntime: null,
};

const VALID_SORT_OPTIONS = new Set<string>(Object.values(SortOption));

const parseOptionalInt = (value: string | null): number | null => {
  if (value === null || value.trim() === "") return null;
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

export interface CatalogUrlState {
  filter: Filter;
  sort: SortOption;
  movieId: string | null;
}

export const parseCatalogSearchParams = (
  searchParams: Pick<URLSearchParams, "get">
): CatalogUrlState => {
  const completedParam = searchParams.get("completed");
  let showCompleted: boolean | null = null;
  if (completedParam === "true") showCompleted = true;
  else if (completedParam === "false") showCompleted = false;

  const brokenParam = searchParams.get("broken");
  const showBroken = brokenParam === "true" || brokenParam === "1";

  const sortParam = searchParams.get("sort");
  const sort =
    sortParam && VALID_SORT_OPTIONS.has(sortParam)
      ? (sortParam as SortOption)
      : SortOption.TITLE_ASC;

  const filter: Filter = {
    title: searchParams.get("title") ?? "",
    genre: searchParams.get("genre") || null,
    director: searchParams.get("director") || null,
    actor: searchParams.get("actor") || null,
    year: searchParams.get("year") || null,
    decade: searchParams.get("decade") || null,
    country: searchParams.get("country")?.trim().toUpperCase() || null,
    quality: searchParams.get("quality") || null,
    showCompleted,
    showBroken,
    minRuntime: parseOptionalInt(searchParams.get("minRuntime")),
    maxRuntime: parseOptionalInt(searchParams.get("maxRuntime")),
  };

  const movieId = searchParams.get("movie") || null;

  return { filter, sort, movieId };
};

export const buildCatalogQueryString = ({
  filter,
  sort,
  movieId,
}: {
  filter?: Filter | null;
  sort?: SortOption;
  movieId?: string | null;
}): string => {
  const params = new URLSearchParams();

  if (filter) {
    if (filter.title?.trim()) params.set("title", filter.title.trim());
    if (filter.genre?.trim()) params.set("genre", filter.genre.trim());
    if (filter.director?.trim()) params.set("director", filter.director.trim());
    if (filter.actor?.trim()) params.set("actor", filter.actor.trim());
    if (filter.year?.trim()) params.set("year", filter.year.trim());
    if (filter.decade?.trim()) params.set("decade", filter.decade.trim());
    if (filter.country?.trim()) params.set("country", filter.country.trim());
    if (filter.quality?.trim()) params.set("quality", filter.quality.trim());
    if (filter.showCompleted === true) params.set("completed", "true");
    else if (filter.showCompleted === false) params.set("completed", "false");
    if (filter.showBroken) params.set("broken", "1");
    if (filter.minRuntime !== null && filter.minRuntime !== undefined) {
      params.set("minRuntime", String(filter.minRuntime));
    }
    if (filter.maxRuntime !== null && filter.maxRuntime !== undefined) {
      params.set("maxRuntime", String(filter.maxRuntime));
    }
  }

  if (sort && sort !== SortOption.TITLE_ASC) {
    params.set("sort", sort);
  }

  if (movieId) {
    params.set("movie", movieId);
  }

  const query = params.toString();
  return query ? `?${query}` : "";
};

export const buildCatalogHref = (state: {
  filter?: Filter | null;
  sort?: SortOption;
  movieId?: string | null;
}): string => {
  return `/${buildCatalogQueryString(state)}`;
};

export const areFiltersEqual = (a?: Filter | null, b?: Filter | null): boolean => {
  const fa = a ?? EMPTY_FILTER;
  const fb = b ?? EMPTY_FILTER;

  return (
    (fa.title?.trim() || "") === (fb.title?.trim() || "") &&
    (fa.genre?.trim() || null) === (fb.genre?.trim() || null) &&
    (fa.director?.trim() || null) === (fb.director?.trim() || null) &&
    (fa.actor?.trim() || null) === (fb.actor?.trim() || null) &&
    (fa.year?.trim() || null) === (fb.year?.trim() || null) &&
    (fa.decade?.trim() || null) === (fb.decade?.trim() || null) &&
    (fa.country?.trim() || null) === (fb.country?.trim() || null) &&
    (fa.quality?.trim() || null) === (fb.quality?.trim() || null) &&
    (fa.showCompleted ?? null) === (fb.showCompleted ?? null) &&
    Boolean(fa.showBroken) === Boolean(fb.showBroken) &&
    (fa.minRuntime ?? null) === (fb.minRuntime ?? null) &&
    (fa.maxRuntime ?? null) === (fb.maxRuntime ?? null)
  );
};
