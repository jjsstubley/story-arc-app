import type { SupabaseClient } from "@supabase/supabase-js";
import { ValidationError } from "~/shared/errors";
import { DEFAULT_STREAMING_SETTINGS, MAX_PROVIDERS } from "../services";
import type { StreamingSettings, StreamingSettingsUpdate } from "../types";

const table = "user_streaming_settings";
const COLUMNS = "watch_region, provider_ids, start_with_my_services, updated_at";

export async function getStreamingSettings(userId: string, supabase: SupabaseClient): Promise<StreamingSettings> {
  const { data, error } = await supabase
    .from(table)
    .select(COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return (data as StreamingSettings | null) ?? DEFAULT_STREAMING_SETTINGS;
}

/** Applies a partial update; fields left out keep their saved value */
export async function updateStreamingSettings(
  userId: string,
  update: StreamingSettingsUpdate,
  supabase: SupabaseClient
): Promise<StreamingSettings> {
  // Only the columns in this update, so two saves in flight can't undo each other
  const { data, error } = await supabase
    .from(table)
    .upsert({ user_id: userId, ...update, updated_at: new Date().toISOString() })
    .select(COLUMNS)
    .single();

  if (error) throw error;
  return data as StreamingSettings;
}

/** Validates a partial update from a request body; unknown fields are ignored */
export function parseStreamingSettingsUpdate(body: Record<string, unknown>): StreamingSettingsUpdate {
  const update: StreamingSettingsUpdate = {};

  if (body.watch_region !== undefined) {
    if (typeof body.watch_region !== "string" || !/^[A-Z]{2}$/.test(body.watch_region)) {
      throw new ValidationError("Choose a country from the list.", "INVALID_REGION");
    }
    update.watch_region = body.watch_region;
  }

  if (body.provider_ids !== undefined) {
    const ids = body.provider_ids;
    if (!Array.isArray(ids) || ids.some((id) => !Number.isInteger(id) || id <= 0)) {
      throw new ValidationError("provider_ids must be a list of provider ids", "INVALID_PROVIDERS");
    }
    const unique = [...new Set(ids as number[])];
    if (unique.length > MAX_PROVIDERS) {
      throw new ValidationError(`You can pick up to ${MAX_PROVIDERS} services.`, "TOO_MANY_PROVIDERS");
    }
    update.provider_ids = unique;
  }

  if (body.start_with_my_services !== undefined) {
    if (typeof body.start_with_my_services !== "boolean") {
      throw new ValidationError("start_with_my_services must be true or false", "INVALID_SETTING");
    }
    update.start_with_my_services = body.start_with_my_services;
  }

  return update;
}
