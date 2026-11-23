import { json, LoaderFunction, type MetaFunction } from "@remix-run/node";

import { useLoaderData, useNavigate } from "@remix-run/react";
import { Stack } from "@chakra-ui/react";

import ResultsLayout from "../_common/results-layout";
import ReactQueryProvider from "~/components/providers/react-query-provider";

import { handleSearchRequest } from "~/utils/loaders/search-request";
import { getSupabaseServerClient } from "~/utils/supabase.server";
import { encodeValues } from "~/utils/helpers";
import { RequestFilterProps } from "~/components/search/filter-search";
import { ServicesSwitch, withServicesMode } from "~/features/streaming";
import { getSearchServices } from "~/features/streaming/index.server";
import { CriteriaBar, describeResults } from "~/features/discover";


export const loader: LoaderFunction = async ({ request }) => {
  const headers = new Headers();

  const supabase = getSupabaseServerClient(request, headers);
  const { data: { session } } = await supabase.auth.getSession()
  const { data: { user } } = await supabase.auth.getUser()
  const services = await getSearchServices(new URL(request.url).searchParams, user?.id ?? null, supabase);

  const {
    results,
    decodedFilters,
    searchParams,
    providers,
    sort,
  } = await handleSearchRequest(request, { includeProviders: true, includeSession: true, services });

  return json({
    session,
    results,
    decodedFilters,
    searchParams,
    providers,
    sort,
    services: { mode: services.mode, hasServices: services.hasServices },
  }, { headers });
};

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const { title } = describeResults(data?.decodedFilters);
  return [
    { title: `Story Arc | ${title}` },
    { name: "description", content: "Query-based film search engine" },
  ];
};

export default function Index() {
  const { results, searchParams, decodedFilters, sort, services } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const { eyebrow, title } = describeResults(decodedFilters);

  return (
    <ReactQueryProvider>
      <ResultsLayout 
        payload={results} 
        eyebrow={eyebrow}
        title={title}
        filters={decodedFilters}  
        sort_by={sort}
        scope={services.mode}
        toolbar={
          <Stack gap={4}>
            <CriteriaBar filters={decodedFilters} />
            <ServicesSwitch
              mode={services.mode}
              hasServices={services.hasServices}
              onChange={(mode) => navigate(`?${withServicesMode(searchParams, mode)}`, { replace: true })}
            />
          </Stack>
        }
        callback={async (pageParam, sort, filters) => {
          const newParams = new URLSearchParams(searchParams);

          const serializedFilters = encodeValues(filters as RequestFilterProps[]) 
          newParams.set("page", pageParam.toString());
          newParams.set("sort", sort.toString());
          newParams.set('filters', serializedFilters || '')

          const res = await fetch(`/api/search/results?${newParams}`);
          const data = await res.json();

          return {
            results: data.results.results,
            page: data.results.page,
            total_pages: data.results.total_pages,
          };
        }}
      />
    </ReactQueryProvider>
  )
}
