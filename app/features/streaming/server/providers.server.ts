import { AppError } from "~/shared/errors";
import { TMDB_API_BASE_URL, TMDB_API_OPTIONS } from "~/utils/services/external/tmdb/config";
import type { WatchProvider, WatchRegion } from "../types";

interface TmdbProvider extends WatchProvider {
  display_priority: number;
  display_priorities?: Record<string, number>;
}

async function tmdb<T>(path: string): Promise<T> {
  const res = await fetch(`${TMDB_API_BASE_URL}${path}`, TMDB_API_OPTIONS);
  if (!res.ok) {
    throw new AppError(`TMDB ${path} failed with ${res.status}`, { code: "TMDB_ERROR", status: 502 });
  }
  return res.json();
}

/** Countries TMDB has streaming data for, by name */
export async function getWatchRegions(): Promise<WatchRegion[]> {
  const data = await tmdb<{ results: { iso_3166_1: string; english_name: string }[] }>(
    "/watch/providers/regions?language=en-US"
  );
  return data.results
    .map((region) => ({ code: region.iso_3166_1, name: region.english_name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Movie streaming services in a region, most prominent first */
export async function getWatchProviders(region: string): Promise<WatchProvider[]> {
  const data = await tmdb<{ results: TmdbProvider[] }>(
    `/watch/providers/movie?language=en-US&watch_region=${encodeURIComponent(region)}`
  );
  const priority = (provider: TmdbProvider) => provider.display_priorities?.[region] ?? provider.display_priority;
  return data.results
    .sort((a, b) => priority(a) - priority(b))
    .map(({ provider_id, provider_name, logo_path }) => ({ provider_id, provider_name, logo_path }));
}
