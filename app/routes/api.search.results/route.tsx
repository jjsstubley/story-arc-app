import { json, LoaderFunction } from "@remix-run/node";
import { getSearchServices } from "~/features/streaming/index.server";
import { handleSearchRequest } from "~/utils/loaders/search-request";
import { getSupabaseServerClient } from "~/utils/supabase.server";

export const loader: LoaderFunction = async ({ request }) => {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);
  const { data: { user } } = await supabase.auth.getUser();
  const services = await getSearchServices(new URL(request.url).searchParams, user?.id ?? null, supabase);

  const {
    results,
    decodedFilters,
    searchParams,
  } = await handleSearchRequest(request, { services });

  return json({ results, decodedFilters, searchParams }, { headers });
};
