// utils/movie-search.ts
import { getMoviesByAdvancedFilters } from "~/utils/services/external/tmdb/discover";
import { decodeValues } from "../helpers";
import type { WatchAvailability } from "~/features/streaming";

export async function handleSearchLists(filters: string, watch?: WatchAvailability | null) {

  let decodedFilters = [];
  if (filters) {
    decodedFilters = decodeValues(filters);
  }

  const [popular, recent, highest_grossing, highest_rated, most_rated] = await Promise.all([
    getMoviesByAdvancedFilters({ payload: decodedFilters, page: '1', sort: 'popularity.desc', watch }),
    getMoviesByAdvancedFilters({ payload: decodedFilters, page: '1', sort: 'primary_release_date.desc', watch }),
    getMoviesByAdvancedFilters({ payload: decodedFilters, page: '1', sort: 'revenue.desc', watch }),
    getMoviesByAdvancedFilters({ payload: decodedFilters, page: '1', sort: 'vote_average.desc', watch }),
    getMoviesByAdvancedFilters({ payload: decodedFilters, page: '1', sort: 'vote_count.desc', watch }),
  ])

  const results = {
    popular,
    recent,
    highest_grossing,
    highest_rated,
    most_rated,
  }


  return {
    results,
    decodedFilters,
  };
}
