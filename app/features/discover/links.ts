import { SERVICES_PARAM, type ServicesMode } from "~/features/streaming";
import { encodeValues } from "~/utils/helpers";
import type { DiscoverFilter } from "./types";

export const RESULTS_PATH = "/search/results";
export const DEFAULT_SORT = "popularity.desc";
/** `?watched=hide` leaves out films the user has watched */
export const WATCHED_PARAM = "watched";

/** `?filters=` for these criteria; empty when there are none */
export function encodeFilters(filters: DiscoverFilter[]): string {
  return encodeValues(filters) ?? "";
}

/** Includes films in this genre, as the genre filter would */
export function genreFilter(genre: { id: number; name: string }): DiscoverFilter {
  return { type: "genre", key: "with_genres", name: [genre.name], value: String(genre.id) };
}

/** Includes films tagged with this TMDB keyword, as the Keywords filter would */
export function keywordFilter(keyword: { id: number; name: string }): DiscoverFilter {
  return { type: "keyword", key: "with_keywords", name: [keyword.name], value: String(keyword.id) };
}

/** The filter results page for these criteria */
export function resultsPath(
  filters: DiscoverFilter[],
  sort: string = DEFAULT_SORT,
  services?: ServicesMode | null,
  { hideWatched = false }: { hideWatched?: boolean } = {}
): string {
  const params = new URLSearchParams({ sort });
  const encoded = encodeFilters(filters);
  if (encoded) params.set("filters", encoded);
  if (services) params.set(SERVICES_PARAM, services);
  if (hideWatched) params.set(WATCHED_PARAM, "hide");
  return `${RESULTS_PATH}?${params}`;
}

export function genreResultsPath(genre: { id: number; name: string }): string {
  return resultsPath([genreFilter(genre)]);
}

/** The current results page with different criteria, keeping its sort and services switch */
export function refinedResultsPath(currentSearch: string, filters: DiscoverFilter[]): string {
  const params = new URLSearchParams(currentSearch);
  const encoded = encodeFilters(filters);
  if (encoded) params.set("filters", encoded);
  else params.delete("filters");
  params.delete("page");
  return `${RESULTS_PATH}?${params}`;
}

/** Heading for a results page: a search for a single genre reads like that genre's page */
export function describeResults(filters?: DiscoverFilter[] | null): { eyebrow: string; title: string } {
  const only = filters?.length === 1 ? filters[0] : null;
  if (only?.key === "with_genres" && only.name?.length === 1 && /^\d+$/.test(String(only.value))) {
    return { eyebrow: "Genre", title: only.name[0] };
  }
  return { eyebrow: "Discover", title: "Results" };
}
