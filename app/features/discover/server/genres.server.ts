import type { SupabaseClient } from "@supabase/supabase-js";
import type { GenreCard } from "../types";

/**
 * TMDB's movie genres, each with the backdrop stored for it in `genres`.
 * That table's ids aren't TMDB ids, so rows are matched by name.
 */
export async function getGenreCards(
  tmdbGenres: { id: number; name: string }[],
  supabase: SupabaseClient
): Promise<GenreCard[]> {
  const { data, error } = await supabase.from("genres").select("name, backdrop_path");
  if (error) throw error;

  const backdrops = new Map<string, string>(
    (data ?? []).map((row: { name: string; backdrop_path: string }) => [row.name.toLowerCase(), row.backdrop_path])
  );
  return tmdbGenres.map((genre) => ({
    id: genre.id,
    name: genre.name,
    backdropPath: backdrops.get(genre.name.toLowerCase()) ?? null,
  }));
}
