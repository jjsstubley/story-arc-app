/** A row in `user_streaming_settings`, or the defaults when the user has none */
export interface StreamingSettings {
  /** ISO 3166-1 country code, e.g. "AU" */
  watch_region: string;
  /** TMDB watch provider ids */
  provider_ids: number[];
  /** Whether searches start limited to the user's services */
  start_with_my_services: boolean;
  /** Null until the user first saves */
  updated_at: string | null;
}

export type StreamingSettingsUpdate = Partial<Pick<StreamingSettings, "watch_region" | "provider_ids" | "start_with_my_services">>;

/** A streaming service offered in a region, from TMDB */
export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

/** A country TMDB has availability data for */
export interface WatchRegion {
  code: string;
  name: string;
}

/** What a discover search needs to keep only films the user can stream */
export interface WatchAvailability {
  region: string;
  providerIds: number[];
}
