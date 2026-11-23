import { json, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { AiDiscoveryView, readAiSearch } from "~/features/discover";
import { getSupabaseServerClient } from "~/utils/supabase.server";

// Only reads the search from the URL; recommendations stream from the client (/api/suggestions)
export async function loader({ request }: LoaderFunctionArgs) {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);
  const { data: { user } } = await supabase.auth.getUser();
  const search = readAiSearch(new URL(request.url).searchParams);
  return json({ search, signedIn: Boolean(user) }, { headers });
}

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data?.search.query ? `Story Arc | ${data.search.query}` : "Story Arc | AI discovery" },
  { name: "description", content: "Describe a film and get recommendations shaped by your taste" },
];

export default function AiDiscoveryRoute() {
  const { search, signedIn } = useLoaderData<typeof loader>();
  return <AiDiscoveryView search={search} signedIn={signedIn} />;
}
