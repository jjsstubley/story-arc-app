import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ServicesMode } from "~/features/streaming";
import { fetchFilmCount } from "./api";

export const discoverKeys = {
  all: ["discover"] as const,
  count: (encodedFilters: string, services: ServicesMode | null) =>
    [...discoverKeys.all, "count", encodedFilters, services] as const,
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
