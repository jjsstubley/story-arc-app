import { getStreamingSettings, parseStreamingSettingsUpdate, updateStreamingSettings } from "~/features/streaming/index.server";
import { apiRoute, readJsonBody } from "~/shared/api/route.server";

const route = apiRoute({
  GET: ({ user, supabase }) => getStreamingSettings(user.id, supabase),

  // Partial update: fields left out keep their saved value
  PATCH: async ({ request, user, supabase }) =>
    updateStreamingSettings(user.id, parseStreamingSettingsUpdate(await readJsonBody(request)), supabase),
});

export const loader = route;
export const action = route;
