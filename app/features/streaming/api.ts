import { apiFetch } from "~/shared/api/client";
import type { StreamingSettings, StreamingSettingsUpdate, WatchProvider } from "./types";

const SETTINGS_URL = "/api/settings/streaming";

export function fetchStreamingSettings(signal?: AbortSignal) {
  return apiFetch<StreamingSettings>(SETTINGS_URL, { signal });
}

export function saveStreamingSettings(update: StreamingSettingsUpdate) {
  return apiFetch<StreamingSettings>(SETTINGS_URL, { method: "PATCH", body: update });
}

export function fetchWatchProviders(region: string, signal?: AbortSignal) {
  return apiFetch<WatchProvider[]>(`/api/streaming/providers?region=${encodeURIComponent(region)}`, { signal });
}
