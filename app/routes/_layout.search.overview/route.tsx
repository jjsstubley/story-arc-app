import { json, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";

import { globalSearch } from "~/features/search/index.server";
import SearchOverview from "./dashboard/searchOverview";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return json(await globalSearch(query));
};

export const meta: MetaFunction<typeof loader> = () => {
  return [
    { title: "Story Arc | Search | Results" },
    { name: "description", content: "Query-based film search engine" },
  ];
};

export default function Index() {
  const results = useLoaderData<typeof loader>();
  return <SearchOverview results={results} />;
}
