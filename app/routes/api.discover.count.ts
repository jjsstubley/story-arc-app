import { publicApiRoute } from "~/shared/api/route.server";
import { countFilms, parseFiltersParam } from "~/features/discover/index.server";
import { getSearchServices } from "~/features/streaming/index.server";

// Live count for the filter dialog's "Show N films" button. Works signed out.
const route = publicApiRoute({
  GET: async ({ request, user, supabase }) => {
    const params = new URL(request.url).searchParams;
    const filters = parseFiltersParam(params.get("filters"));
    const services = await getSearchServices(params, user?.id ?? null, supabase);
    return countFilms(filters, services.watch);
  },
});

export const loader = route;
