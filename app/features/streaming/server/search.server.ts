import type { SupabaseClient } from "@supabase/supabase-js";
import { SERVICES_PARAM, hasServices, resolveServicesMode, type ServicesMode } from "../services";
import type { WatchAvailability } from "../types";
import { getStreamingSettings } from "./settings.server";

export interface SearchServices {
  /** Where the switch is, after applying the user's default */
  mode: ServicesMode;
  /** False when signed out or no services are saved; the switch can't do anything then */
  hasServices: boolean;
  /** Pass to the discover search; null when results shouldn't be limited */
  watch: WatchAvailability | null;
}

/**
 * Works out whether a search should be limited to the user's streaming
 * services, from the URL's `services` param and their saved settings.
 */
export async function getSearchServices(
  searchParams: URLSearchParams,
  userId: string | null,
  supabase: SupabaseClient
): Promise<SearchServices> {
  const settings = userId ? await getStreamingSettings(userId, supabase) : null;
  const mode = resolveServicesMode(searchParams.get(SERVICES_PARAM), settings);
  const usable = hasServices(settings);

  return {
    mode,
    hasServices: usable,
    watch: usable && mode === "mine" ? { region: settings.watch_region, providerIds: settings.provider_ids } : null,
  };
}
