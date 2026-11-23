import { apiFetch } from "~/shared/api/client";
import { SERVICES_PARAM, type ServicesMode } from "~/features/streaming";

export function fetchFilmCount(encodedFilters: string, services: ServicesMode | null, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (encodedFilters) params.set("filters", encodedFilters);
  if (services) params.set(SERVICES_PARAM, services);
  return apiFetch<{ total: number }>(`/api/discover/count?${params}`, { signal });
}
