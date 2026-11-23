import { json, LoaderFunction, type MetaFunction } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import { Flex, Stack } from "@chakra-ui/react";
import { useMemo } from "react";

import ResultsLayout from "../_common/results-layout";
import ReactQueryProvider from "~/components/providers/react-query-provider";

import { getSupabaseServerClient } from "~/utils/supabase.server";
import { encodeValues } from "~/utils/helpers";
import { RequestFilterProps } from "~/components/search/filter-search";
import { SERVICES_PARAM, ServicesSwitch, withServicesMode } from "~/features/streaming";
import { getSearchServices } from "~/features/streaming/index.server";
import { CriteriaBar, HideWatchedSwitch, TASTE_SORT, describeResults, withHideWatched } from "~/features/discover";
import { getDiscoverResults, readDiscoverRequest } from "~/features/discover/index.server";

export const loader: LoaderFunction = async ({ request }) => {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);
  const { data: { session } } = await supabase.auth.getSession();
  const { data: { user } } = await supabase.auth.getUser();
  const url = new URL(request.url);
  const services = await getSearchServices(url.searchParams, user?.id ?? null, supabase);
  const criteria = readDiscoverRequest(url.searchParams, Boolean(user));

  const results = await getDiscoverResults({ ...criteria, watch: services.watch, userId: user?.id ?? null }, supabase);

  // Pin the resolved switch in the params, so later pages fetched from the client match the first
  const searchParams = new URLSearchParams(url.searchParams);
  searchParams.set(SERVICES_PARAM, services.mode);

  return json({
    session,
    results,
    decodedFilters: criteria.filters,
    searchParams: searchParams.toString(),
    sort: criteria.sort,
    hideWatched: criteria.hideWatched,
    signedIn: Boolean(user),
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
  const { results, searchParams, decodedFilters, sort, services, hideWatched, signedIn } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const { eyebrow, title } = describeResults(decodedFilters);
  const sortOptions = useMemo(() => (signedIn ? [{ label: "Best for me", value: TASTE_SORT }] : undefined), [signedIn]);
  // The grid changes sort and page with replaceState, so build switches' URLs from the live one
  const liveSearch = () => window.location.search;

  return (
    <ReactQueryProvider>
      <ResultsLayout 
        payload={results} 
        eyebrow={eyebrow}
        title={title}
        filters={decodedFilters}  
        sort_by={sort}
        scope={`${services.mode}:${hideWatched ? "hide-watched" : "all"}`}
        sortOptions={sortOptions}
        toolbar={
          <Stack gap={4}>
            <CriteriaBar filters={decodedFilters} />
            <Flex gap={6} rowGap={3} wrap="wrap" align="center">
              <ServicesSwitch
                mode={services.mode}
                hasServices={services.hasServices}
                onChange={(mode) => navigate(`?${withServicesMode(liveSearch(), mode)}`, { replace: true })}
              />
              {signedIn && (
                <HideWatchedSwitch
                  checked={hideWatched}
                  onChange={(hide) => navigate(`?${withHideWatched(liveSearch(), hide)}`, { replace: true })}
                />
              )}
            </Flex>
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
