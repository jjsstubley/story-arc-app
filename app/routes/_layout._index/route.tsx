import { json, LoaderFunctionArgs, LoaderFunction, type MetaFunction } from "@remix-run/node";

import { getSupabaseServerClient } from "~/utils/supabase.server";
import { useLoaderData } from "@remix-run/react";
import HomeDashboard from "./dashboards/home";
import { spotlightPreloadLink } from "~/components/media/spotlight-hero";
import { getMoviesByPopularity, getMoviesByTopRated, getMoviesNowPlaying } from "~/utils/services/external/tmdb/movie-lists";
import { getTrendingMovies, getTrendingPeople, getTrendingTvShows } from "~/utils/services/external/tmdb/trending";
import { getPublicCollectionsWithMovies } from "~/features/collections/index.server";
import { MovieListsInterface } from "~/interfaces/tmdb/movie-lists";
import { TrendingMoviesInterface, TrendingTVSeriesListsInterface } from "~/interfaces/tmdb/trending";

export const loader: LoaderFunction = async ({ request } : LoaderFunctionArgs) => {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);
  const { data: { session } } = await supabase.auth.getSession();

  // No `await` inside the arrays: everything runs in parallel
  const [collections, movieLists, trendingPeople] = await Promise.all([
    getPublicCollectionsWithMovies(supabase),
    Promise.all([
      getMoviesByPopularity({page: 1}),
      getMoviesNowPlaying(),
      getMoviesByTopRated({page: 1}),
      getTrendingMovies({time: 'day'}),
      getTrendingTvShows({time: 'day'}),
    ]) as Promise<[
      MovieListsInterface,
      MovieListsInterface,
      MovieListsInterface,
      TrendingMoviesInterface,
      TrendingTVSeriesListsInterface
    ]>,
    getTrendingPeople({time: 'day'}),
  ]);

  return json({ session, movieLists, trendingPeople, collections }, { headers });
};

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const spotlight = (data as { movieLists?: [MovieListsInterface] } | undefined)?.movieLists?.[0]?.results?.[0];
  return [
    { title: "Story Arc" },
    { name: "description", content: "Welcome to Remix!" },
    // The first spotlight slide's backdrop is the page's LCP image
    ...spotlightPreloadLink(spotlight?.backdrop_path),
  ];
};


export default function Index() {
  const { movieLists, trendingPeople, collections, session } = useLoaderData<typeof loader>();
  return <HomeDashboard movieLists={movieLists} trendingPeople={trendingPeople} collections={collections} signedIn={Boolean(session)} />;
}
