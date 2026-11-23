import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ServicesMode } from "~/features/streaming";
import { fetchFilmCount, fetchTrendingPicks, searchFilterItems } from "./api";
import type { SearchKind } from "./types";

export const discoverKeys = {
  all: ["discover"] as const,
  count: (encodedFilters: string, services: ServicesMode | null) =>
    [...discoverKeys.all, "count", encodedFilters, services] as const,
  trending: () => [...discoverKeys.all, "trending"] as const,
  search: (kind: SearchKind, query: string) => [...discoverKeys.all, "search", kind, query] as const,
};

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** How many films the filter dialog's criteria match; waits for edits to settle and keeps the last count meanwhile */
export function useFilmCount(encodedFilters: string, services: ServicesMode | null) {
  const filters = useDebounced(encodedFilters, 350);
  return useQuery({
    queryKey: discoverKeys.count(filters, services),
    queryFn: ({ signal }) => fetchFilmCount(filters, services, signal),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

/** Crew and keywords from this week's trending films; only fetched once a section needs them */
export function useTrendingPicks({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: discoverKeys.trending(),
    queryFn: ({ signal }) => fetchTrendingPicks(signal),
    enabled,
    staleTime: 60 * 60 * 1000,
  });
}

/** TMDB search for a filter's search box; waits for typing to settle */
export function useFilterItemSearch(kind: SearchKind, query: string) {
  const q = useDebounced(query.trim(), 300);
  return useQuery({
    queryKey: discoverKeys.search(kind, q),
    queryFn: ({ signal }) => searchFilterItems(kind, q, signal),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 10 * 60 * 1000,
  });
}
