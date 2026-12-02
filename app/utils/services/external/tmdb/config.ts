export const TMDB_API_BASE_URL = 'https://api.themoviedb.org/3';

export const TMDB_API_OPTIONS = {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization: `Bearer ${process.env.VITE_TMDB_ACCESS_TOKEN}`,
    }
};
/** GET a TMDB endpoint, throwing on a non-2xx so callers (and caches) don't treat an error body as data. */
export async function fetchTmdbJson(url: string) {
  const res = await fetch(url, TMDB_API_OPTIONS);
  if (!res.ok) throw new Error(`TMDB ${res.status} for ${url}`);
  return res.json();
}
