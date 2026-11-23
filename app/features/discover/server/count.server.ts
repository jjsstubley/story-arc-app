import { ValidationError } from "~/shared/errors";
import type { WatchAvailability } from "~/features/streaming";
import { decodeValues } from "~/utils/helpers";
import { getMoviesByAdvancedFilters } from "~/utils/services/external/tmdb/discover";
import type { DiscoverFilter } from "../types";

/** Decodes the `?filters=` param; empty means no criteria */
export function parseFiltersParam(encoded: string | null): DiscoverFilter[] {
  if (!encoded) return [];
  try {
    const filters = decodeValues(encoded);
    if (Array.isArray(filters)) return filters;
  } catch {
    // fall through
  }
  throw new ValidationError("Those filters couldn't be read. Try clearing them and starting again.", "INVALID_FILTERS");
}

/** How many films match these criteria (TMDB's total for the first page) */
export async function countFilms(filters: DiscoverFilter[], watch: WatchAvailability | null): Promise<{ total: number }> {
  const results = await getMoviesByAdvancedFilters({
    payload: filters.map((filter) => ({ key: filter.key, value: String(filter.value) })),
    page: "1",
    watch,
  });
  if (typeof results?.total_results !== "number") throw new Error("TMDB discover returned no total");
  return { total: results.total_results };
}
