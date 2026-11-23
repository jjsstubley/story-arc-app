// Client- and server-safe helpers for the "only my services" search switch.
import type { StreamingSettings } from "./types";

/** URL search param holding the switch: "mine" or "all". Absent means the user's default. */
export const SERVICES_PARAM = "services";

export type ServicesMode = "mine" | "all";

export const MAX_PROVIDERS = 50;

export const DEFAULT_STREAMING_SETTINGS: StreamingSettings = {
  watch_region: "AU",
  provider_ids: [],
  start_with_my_services: true,
  updated_at: null,
};

export function parseServicesMode(value: string | null | undefined): ServicesMode | null {
  return value === "mine" || value === "all" ? value : null;
}

/** The URL's choice wins; otherwise the user's "start with my services" setting */
export function resolveServicesMode(param: string | null | undefined, settings: StreamingSettings | null): ServicesMode {
  const startOn = settings?.start_with_my_services ?? DEFAULT_STREAMING_SETTINGS.start_with_my_services;
  return parseServicesMode(param) ?? (startOn ? "mine" : "all");
}

export function hasServices(settings: StreamingSettings | null | undefined): settings is StreamingSettings {
  return Boolean(settings && settings.provider_ids.length > 0);
}

/** A copy of `search` with the switch set and paging reset */
export function withServicesMode(search: string | URLSearchParams, mode: ServicesMode): URLSearchParams {
  const params = new URLSearchParams(search);
  params.set(SERVICES_PARAM, mode);
  params.set("page", "1");
  return params;
}
