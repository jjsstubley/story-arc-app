import { json, LoaderFunction } from "@remix-run/node";
import { getDiscoverResults, readDiscoverRequest } from "~/features/discover/index.server";
import { getSearchServices } from "~/features/streaming/index.server";
import { getSupabaseServerClient } from "~/utils/supabase.server";

// Later pages for the filter results grid. Returns `{ results: <TMDB-style page> }`.
export const loader: LoaderFunction = async ({ request }) => {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);
  const { data: { user } } = await supabase.auth.getUser();
  const params = new URL(request.url).searchParams;
  const services = await getSearchServices(params, user?.id ?? null, supabase);
  const criteria = readDiscoverRequest(params, Boolean(user));

  const results = await getDiscoverResults({ ...criteria, watch: services.watch, userId: user?.id ?? null }, supabase);
  return json({ results }, { headers });
};
