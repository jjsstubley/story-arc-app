import { json, LoaderFunctionArgs, LoaderFunction, type MetaFunction } from "@remix-run/node";

import { getSupabaseServerClient } from "~/utils/supabase.server";
import { useLoaderData } from "@remix-run/react";
import MovieDetails from "./dashboards/movieDetails";
import { tmdbPreloadLink, IMAGE_SIZES } from "~/shared/tmdb-image";

import { getMovieDetailsById } from "~/utils/services/external/tmdb/movies";
import { describeStory } from "~/features/films";
import { getStoryProfile } from "~/features/films/index.server";

export const loader: LoaderFunction = async ({ request, params } : LoaderFunctionArgs) => {
  const headers = new Headers();
  const { movieId } = params; 
  const supabase = getSupabaseServerClient(request, headers);
  const { data: { session } } = await supabase.auth.getSession()
  
  if (movieId) {
    const [ movieDetails, story ] = await Promise.all([
      getMovieDetailsById({movie_id: parseInt(movieId), append_to_response:['similar', 'reviews', 'keywords', 'watch/providers', 'videos', 'credits']}),
      // The story section is optional: a failure here mustn't break the page
      getStoryProfile(parseInt(movieId), supabase)
        .then((profile) => (profile ? describeStory(profile) : null))
        .catch((error) => {
          console.error(`Couldn't load the story profile for movie ${movieId}:`, error);
          return null;
        }),
    ]);

    const movieData = {
      details: movieDetails,
      story,
    }

    return json({ session, movieData }, { headers });
  }

  return json({ session }, { headers });
};

export const meta: MetaFunction<typeof loader> = ({data}) => {
  return [
    { title: "Story Arc | Movie | {Movie ID}" },
    { name: "description", content: "Query-based film search engine" },
    // Matches the hero's srcset (MovieHero -> MediaImage), so only one size is fetched
    ...tmdbPreloadLink(data?.movieData?.details?.backdrop_path, "backdrop", IMAGE_SIZES.main),
  ];
};

export default function Index() {
  const { movieData } = useLoaderData<typeof loader>();
  
  return (
    <MovieDetails movieData={movieData} />
  );
}