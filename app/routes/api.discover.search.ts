import { publicApiRoute } from "~/shared/api/route.server";
import { parseSearchKind, searchFilterItems } from "~/features/discover/index.server";

// Search boxes in the filter dialog: ?kind=keyword|company|person&query=
const route = publicApiRoute({
  GET: async ({ request }) => {
    const params = new URL(request.url).searchParams;
    return searchFilterItems(parseSearchKind(params.get("kind")), params.get("query") ?? "");
  },
});

export const loader = route;
