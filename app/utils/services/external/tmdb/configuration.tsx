import { TMDB_API_BASE_URL, fetchTmdbJson } from "./config";
import { cachedFor, SIX_HOURS } from "~/shared/cache.server";

const SEGMENT_ENDPOINT = '/configuration'

// Reference data that rarely changes; cached so the layout loader doesn't refetch it per request
const loadAvailableRegions = cachedFor(SIX_HOURS, () => fetchTmdbJson(`${TMDB_API_BASE_URL}${SEGMENT_ENDPOINT}/countries?language=en-US`));

export async function getAvailableRegions() {
    try {
        return await loadAvailableRegions()
    } catch (err) {
        console.error(err)
        return []
    }
}
// Reference data that rarely changes; cached so the layout loader doesn't refetch it per request
const loadAvailableLanguages = cachedFor(SIX_HOURS, () => fetchTmdbJson(`${TMDB_API_BASE_URL}${SEGMENT_ENDPOINT}/languages`));

export async function getAvailableLanguages() {
    try {
        return await loadAvailableLanguages()
    } catch (err) {
        console.error(err)
        return []
    }
}
