import type { SupabaseClient } from "@supabase/supabase-js";
import type { WatchAvailability } from "~/features/streaming";
import { getTastePreferences } from "~/features/taste/index.server";
import { getWatchedMovieIds } from "~/features/watched/index.server";
import type { TmdbMovieSummaryInterface } from "~/interfaces/tmdb/movie/summary";
import { getMoviesByAdvancedFilters } from "~/utils/services/external/tmdb/discover";
import { DEFAULT_SORT } from "../links";
import { TASTE_POOL_PAGES, TASTE_SORT, effectiveSort, parseHideWatched } from "../results";
import { parseFiltersParam } from "./count.server";
import { tasteScore, type ScorableProfile, type TastePrefsForScoring } from "../taste-score";
import type { DiscoverFilter } from "../types";

export interface DiscoverResultsInput {
  filters: DiscoverFilter[];
  /** Already resolved with effectiveSort */
  sort: string;
  page: number;
  watch: WatchAvailability | null;
  hideWatched: boolean;
  userId: string | null;
}

/** The shape of a TMDB discover page, which the results grid pages through */
export interface DiscoverResultsPage {
  results: TmdbMovieSummaryInterface[];
  page: number;
  total_pages: number;
  total_results: number;
}

interface TmdbPage {
  results?: TmdbMovieSummaryInterface[];
  page?: number;
  total_pages?: number;
  total_results?: number;
}

const AXIS_COLUMNS = ["ending", "pacing", "structure", "focus", "tone", "resolution"] as const;

async function fetchPage(input: DiscoverResultsInput, page: number, sort: string): Promise<TmdbPage> {
  const data = (await getMoviesByAdvancedFilters({
    payload: input.filters.map((filter) => ({ key: filter.key, value: String(filter.value) })),
    page: String(page),
    sort,
    watch: input.watch,
  })) as TmdbPage;
  if (!Array.isArray(data?.results)) throw new Error("TMDB discover returned no results");
  return data;
}

/**
 * One page of filter results. With "Hide watched", the user's watched films
 * are dropped (so a page can hold fewer than 20; TMDB's total still counts
 * them). "Best for me" returns the whole ranked pool as a single page.
 */
export async function getDiscoverResults(input: DiscoverResultsInput, supabase: SupabaseClient): Promise<DiscoverResultsPage> {
  const watchedPromise = input.hideWatched && input.userId ? getWatchedMovieIds(input.userId, supabase) : Promise.resolve(new Set<number>());

  if (input.sort === TASTE_SORT && input.userId) {
    return getTasteRankedPool(input, input.userId, await watchedPromise, supabase);
  }

  const [data, watched] = await Promise.all([fetchPage(input, input.page, input.sort === TASTE_SORT ? DEFAULT_SORT : input.sort), watchedPromise]);
  return {
    results: (data.results ?? []).filter((film) => !watched.has(film.id)),
    page: data.page ?? input.page,
    total_pages: data.total_pages ?? input.page,
    total_results: data.total_results ?? 0,
  };
}

async function getTasteRankedPool(
  input: DiscoverResultsInput,
  userId: string,
  watched: Set<number>,
  supabase: SupabaseClient
): Promise<DiscoverResultsPage> {
  // The pool is one page; anything after it is empty
  if (input.page > 1) return { results: [], page: input.page, total_pages: 1, total_results: 0 };

  const [pages, preferences] = await Promise.all([
    Promise.all(Array.from({ length: TASTE_POOL_PAGES }, (_, i) => fetchPage(input, i + 1, DEFAULT_SORT).catch(() => null))),
    getTastePreferences(userId, supabase),
  ]);

  const seen = new Set<number>();
  const pool = pages
    .flatMap((page) => page?.results ?? [])
    .filter((film) => !watched.has(film.id) && !seen.has(film.id) && seen.add(film.id));
  if (pool.length === 0) return { results: [], page: 1, total_pages: 1, total_results: 0 };

  const profiles = await getProfiles(pool.map((film) => film.id), supabase);
  const prefs: TastePrefsForScoring = {
    favourite_genre_ids: preferences.favourite_genre_ids,
    avoided_genre_ids: preferences.avoided_genre_ids,
    eras: preferences.eras,
    languages: preferences.languages,
    story_axes: preferences.story_axes,
    arc_types: preferences.arc_types,
    keywords: preferences.keywords.map((keyword) => keyword.name),
  };

  const ranked = pool
    .map((film, rank) => ({ film, score: tasteScore(film, prefs, profiles.get(film.id) ?? null, rank, pool.length) }))
    .sort((a, b) => b.score - a.score)
    .map(({ film }) => film);

  return { results: ranked, page: 1, total_pages: 1, total_results: ranked.length };
}

/** Story profiles for the films that have one (everyone can read them) */
async function getProfiles(ids: number[], supabase: SupabaseClient): Promise<Map<number, ScorableProfile>> {
  const { data, error } = await supabase
    .from("film_story_profiles")
    .select("tmdb_movie_id, arc_type, axis_ending, axis_pacing, axis_structure, axis_focus, axis_tone, axis_resolution, movies(keywords)")
    .in("tmdb_movie_id", ids);
  if (error) throw error;

  const profiles = new Map<number, ScorableProfile>();
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    const movie = row.movies as { keywords?: string[] } | { keywords?: string[] }[] | null;
    const keywords = (Array.isArray(movie) ? movie[0]?.keywords : movie?.keywords) ?? [];
    profiles.set(Number(row.tmdb_movie_id), {
      arc_type: String(row.arc_type),
      axes: Object.fromEntries(AXIS_COLUMNS.map((axis) => [axis, Number(row[`axis_${axis}`])])),
      keywords,
    });
  }
  return profiles;
}

/** Reads a results request's criteria; unreadable filters count as none rather than failing the page */
export function readDiscoverRequest(params: URLSearchParams, signedIn: boolean) {
  let filters: DiscoverFilter[] = [];
  try {
    filters = parseFiltersParam(params.get("filters"));
  } catch {
    filters = [];
  }
  return {
    filters,
    sort: effectiveSort(params.get("sort"), signedIn),
    page: Math.max(1, Number(params.get("page")) || 1),
    hideWatched: signedIn && parseHideWatched(params),
  };
}
