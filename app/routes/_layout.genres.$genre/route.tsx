import { redirect, type LoaderFunctionArgs } from "@remix-run/node";
import { genreResultsPath } from "~/features/discover";
import { GenreInterface } from "~/interfaces/tmdb/genre";
import { slugify } from "~/utils/helpers";
import { getOfficialMovieGenres } from "~/utils/services/external/tmdb/genres";

/** Old genre pages are now filter results for that genre, which can be refined further */
export async function loader({ params }: LoaderFunctionArgs) {
  const wanted = (params.genre ?? "").toLowerCase();
  const { genres } = await getOfficialMovieGenres();
  const genre = (genres as GenreInterface[]).find(
    (g) => g.name.toLowerCase() === wanted || slugify(g.name) === wanted
  );
  if (!genre) throw new Response("Genre not found", { status: 404 });

  return redirect(genreResultsPath(genre));
}
