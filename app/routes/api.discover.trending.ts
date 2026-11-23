import { publicApiRoute } from "~/shared/api/route.server";
import { getTrendingPicks } from "~/features/discover/index.server";

// Suggested crew and keywords for the filter dialog. Works signed out.
const route = publicApiRoute({
  GET: () => getTrendingPicks(),
});

export const loader = route;
