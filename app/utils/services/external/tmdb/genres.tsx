import { TMDB_API_BASE_URL, TMDB_API_OPTIONS, fetchTmdbJson } from "./config";
import { cachedFor, SIX_HOURS } from "~/shared/cache.server";

const SEGMENT_ENDPOINT = '/genre'

// Reference data that rarely changes; cached so the layout loader doesn't refetch it per request
const loadOfficialMovieGenres = cachedFor(SIX_HOURS, () => fetchTmdbJson(`${TMDB_API_BASE_URL}${SEGMENT_ENDPOINT}/movie/list?language=en-US`));

export async function getOfficialMovieGenres() {
    try {
        return await loadOfficialMovieGenres()
    } catch (err) {
        console.error(err)
        return []
    }
}

export async function getOfficialTVGenres() {
    const url = `${TMDB_API_BASE_URL}${SEGMENT_ENDPOINT}/tv/list?language=en-US`;
    
    try {
        const res = await fetch(url, TMDB_API_OPTIONS)
        return res.json()
    } catch (err) {
        console.error(err)
        return []
    }
    
}

