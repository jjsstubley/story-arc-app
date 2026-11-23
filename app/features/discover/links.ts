import { encodeValues } from "~/utils/helpers";
import type { DiscoverFilter } from "./types";

export const RESULTS_PATH = "/search/results";
export const DEFAULT_SORT = "popularity.desc";

/** Includes films in this genre, as the genre filter would */
export function genreFilter(genre: { id: number; name: string }): DiscoverFilter {
  return { type: "genre", key: "with_genres", name: [genre.name], value: String(genre.id) };
}

/** The filter results page for these criteria */
export function resultsPath(filters: DiscoverFilter[], sort: string = DEFAULT_SORT): string {
  const params = new URLSearchParams({ sort });
  const encoded = encodeValues(filters);
  if (encoded) params.set("filters", encoded);
  return `${RESULTS_PATH}?${params}`;
}

export function genreResultsPath(genre: { id: number; name: string }): string {
  return resultsPath([genreFilter(genre)]);
}

/** Heading for a results page: a search for a single genre reads like that genre's page */
export function describeResults(filters?: DiscoverFilter[] | null): { eyebrow: string; title: string } {
  const only = filters?.length === 1 ? filters[0] : null;
  if (only?.key === "with_genres" && only.name?.length === 1 && /^\d+$/.test(String(only.value))) {
    return { eyebrow: "Genre", title: only.name[0] };
  }
  return { eyebrow: "Discover", title: "Results" };
}
