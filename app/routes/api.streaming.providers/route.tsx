import { getWatchProviders } from "~/features/streaming/index.server";
import { publicApiRoute } from "~/shared/api/route.server";
import { ValidationError } from "~/shared/errors";

// TMDB data, not account data, so it works signed out
const route = publicApiRoute({
  GET: ({ request }) => {
    const region = new URL(request.url).searchParams.get("region") ?? "";
    if (!/^[A-Z]{2}$/.test(region)) throw new ValidationError("Choose a country from the list.", "INVALID_REGION");
    return getWatchProviders(region);
  },
});

export const loader = route;
