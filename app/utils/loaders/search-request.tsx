// utils/movie-search.ts
import { getMoviesByAdvancedFilters } from "~/utils/services/external/tmdb/discover";
import { getMovieProviders } from "~/utils/services/external/tmdb/watch-providers"; // optional, for main loader
import { decodeValues } from "../helpers";
import { SERVICES_PARAM, type WatchAvailability, type ServicesMode } from "~/features/streaming";

export async function handleSearchRequest(
  request: Request,
  options?: {
    includeProviders?: boolean,
    includeSession?: boolean,
    /** Limits results to the user's streaming services (see getSearchServices) */
    services?: { mode: ServicesMode, watch: WatchAvailability | null },
  }
) {
  const url = new URL(request.url);
//   const query = url.searchParams.get("search");
  const page = url.searchParams.get("page") || "1";
  const sort = url.searchParams.get("sort") || "popularity.desc";
  const filters = url.searchParams.get("filters");

  let decodedFilters = [];
  if (filters) {
    decodedFilters = decodeValues(filters);
  }

  const resultsPromise = getMoviesByAdvancedFilters({ payload: decodedFilters, page, sort, watch: options?.services?.watch });

  const providersPromise = options?.includeProviders ? getMovieProviders() : Promise.resolve(null);

  const [results, providers] = await Promise.all([
    resultsPromise,
    providersPromise,
  ]);

  // Pin the resolved switch in the params, so later pages fetched from the client match the first
  const searchParams = new URLSearchParams(url.searchParams);
  if (options?.services) searchParams.set(SERVICES_PARAM, options.services.mode);

  return {
    results,
    decodedFilters,
    searchParams: searchParams.toString(),
    sort,
    providers,
  };
}
