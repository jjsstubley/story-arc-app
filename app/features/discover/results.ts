import { DEFAULT_SORT, WATCHED_PARAM } from "./links";

export { WATCHED_PARAM };

/** The "Best for me" sort. TMDB can't sort by it; the server ranks a pool of matches instead. */
export const TASTE_SORT = "taste.desc";
/** How many of the most popular matches "Best for me" ranks (TMDB pages of 20) */
export const TASTE_POOL_PAGES = 5;

export function parseHideWatched(params: URLSearchParams): boolean {
  return params.get(WATCHED_PARAM) === "hide";
}

export function withHideWatched(search: string | URLSearchParams, hide: boolean): string {
  const params = new URLSearchParams(search);
  if (hide) params.set(WATCHED_PARAM, "hide");
  else params.delete(WATCHED_PARAM);
  params.delete("page");
  return params.toString();
}

/** The sort actually used: "Best for me" needs an account */
export function effectiveSort(sort: string | null, signedIn: boolean): string {
  if (!sort) return DEFAULT_SORT;
  return sort === TASTE_SORT && !signedIn ? DEFAULT_SORT : sort;
}
