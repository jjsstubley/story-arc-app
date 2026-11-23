import { TMDB_API_BASE_URL, TMDB_API_OPTIONS } from "./config";

const SEGMENT_ENDPOINT = '/discover'

interface payloadProps {
    key: string,
    value: string,
}

const defaultSort = 'popularity.dec'

const defaultParams = {
    include_adult: 'false',
    include_video: 'false',
    language: 'en-US',
    watch_region: 'AU'
};

/** Limits results to films streaming on these services in this region */
interface WatchAvailability {
    region: string,
    providerIds: number[],
}

// Subscription, free and ad-supported: ways to watch without paying per film
const STREAMING_MONETIZATION_TYPES = 'flatrate|free|ads'

export async function getMoviesByAdvancedFilters({ payload, page, sort=defaultSort, watch }: { payload?: payloadProps[], page: string, sort?: string, watch?: WatchAvailability | null }) {

    const params = new URLSearchParams({
        ...defaultParams,
        page: page,
        sort_by: sort,
    });

    if (payload && payload.length > 0) { 
        payload.forEach((i) => {
            params.append(i.key, i.value)
        })
    }

    // set() replaces any provider or region filter picked by hand
    if (watch && watch.providerIds.length > 0) {
        params.set('watch_region', watch.region)
        params.set('with_watch_providers', watch.providerIds.join('|'))
        params.set('with_watch_monetization_types', STREAMING_MONETIZATION_TYPES)
    }
      
    const url = `${TMDB_API_BASE_URL}${SEGMENT_ENDPOINT}/movie?${params.toString()}`;
    
    try {
        const res = await fetch(url, TMDB_API_OPTIONS)
        return res.json()
    } catch (err) {
        console.error(err)
        return []
    }
    
}

export async function getMoviesByGenre({ genre, page=1, sort=defaultSort }: { genre: number, page?: number, sort?: string }) {
    return await getMoviesByAdvancedFilters({payload: [{key: 'with_genres', value: genre.toString()}], page: page.toString(), sort: sort})
}

export async function getMoviesByKeyword({ keyword, page=1, sort=defaultSort }: { keyword: number, page?: number, sort?: string }) {
  return await getMoviesByAdvancedFilters({payload: [{key: 'with_keywords', value: keyword.toString()}], page: page.toString(), sort: sort})
}