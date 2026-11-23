import { apiFetch } from "~/shared/api/client";
import { SERVICES_PARAM, type ServicesMode } from "~/features/streaming";
import type { ListItem, SearchKind, TrendingPicks } from "./types";

export function fetchFilmCount(encodedFilters: string, services: ServicesMode | null, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (encodedFilters) params.set("filters", encodedFilters);
  if (services) params.set(SERVICES_PARAM, services);
  return apiFetch<{ total: number }>(`/api/discover/count?${params}`, { signal });
}

export function fetchTrendingPicks(signal?: AbortSignal) {
  return apiFetch<TrendingPicks>("/api/discover/trending", { signal });
}

export function searchFilterItems(kind: SearchKind, query: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ kind, query });
  return apiFetch<ListItem[]>(`/api/discover/search?${params}`, { signal });
}
