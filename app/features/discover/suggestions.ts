import type { ListItem } from "./types";

// Hand-picked suggestions for the filter dialog. TMDB ids were checked against the API (Nov 2026).

/** Story keywords that make useful starting points */
export const CURATED_KEYWORDS: ListItem[] = [
  ["10051", "heist"], ["4379", "time travel"], ["4565", "dystopia"],
  ["9672", "based on true story"], ["818", "based on novel or book"], ["10714", "serial killer"],
  ["12377", "zombie"], ["310", "artificial intelligence (a.i.)"], ["3801", "space travel"],
  ["7312", "road trip"], ["163053", "found footage"], ["4458", "post-apocalyptic future"], ["10453", "con artist"],
  ["3358", "haunted house"], ["207268", "neo-noir"], ["5565", "biography"], ["6075", "sports"],
].map(([id, name]) => ({ id, name }));

/**
 * Story arcs, as the TMDB keywords that tag them. TMDB keywords are added by
 * volunteers, so coverage is patchy; only arcs tagged on 50+ films are here.
 * They share `with_keywords` with the Keywords section (TMDB takes one list).
 */
export const STORY_ARCS: ListItem[] = [
  ["10683", "Coming of age"], ["9748", "Revenge"], ["11436", "Redemption"], ["10614", "Tragedy"],
  ["6974", "Rise and fall"], ["5626", "Rags to riches"], ["240", "Underdog"], ["207372", "Quest"],
  ["10349", "Survival"], ["11860", "Fish out of water"], ["2796", "Self-discovery"], ["4375", "Transformation"],
  ["34004", "Second chance"], ["11323", "Descent into madness"], ["156064", "Homecoming"], ["167982", "Unlikely friendship"],
  ["248927", "Found family"], ["3691", "Forbidden love"], ["269233", "Good versus evil"], ["3394", "Identity crisis"],
  ["1599", "Midlife crisis"],
].map(([id, name]) => ({ id, name }));

export const STORY_ARC_IDS = new Set(STORY_ARCS.map((arc) => arc.id));

/** Well-known studios (US entities, where TMDB has duplicates) */
export const POPULAR_STUDIOS: ListItem[] = [
  ["41077", "A24"], ["10342", "Studio Ghibli"], ["3172", "Blumhouse Productions"], ["3", "Pixar"],
  ["420", "Marvel Studios"], ["174", "Warner Bros. Pictures"], ["33", "Universal Pictures"], ["4", "Paramount Pictures"],
  ["5", "Columbia Pictures"], ["2", "Walt Disney Pictures"], ["1632", "Lionsgate"], ["10146", "Focus Features"],
  ["90733", "NEON"], ["521", "DreamWorks Animation"], ["923", "Legendary Pictures"], ["56", "Amblin Entertainment"],
  ["11537", "LAIKA"], ["13184", "Annapurna Pictures"],
].map(([id, name]) => ({ id, name }));

/** ISO 3166-1 codes of the countries most films come from; names come from TMDB's list */
export const TOP_COUNTRY_CODES = ["US", "GB", "FR", "JP", "KR", "IN", "DE", "IT", "ES", "CA", "AU", "MX", "CN", "HK", "SE", "DK", "BR", "IE"];

/** ISO 639-1 codes; "cn" is TMDB's code for Cantonese */
export const TOP_LANGUAGE_CODES = ["en", "fr", "es", "ja", "ko", "hi", "de", "it", "zh", "cn", "pt", "sv", "da", "ru"];

/** Picks from a full list in the order given, skipping codes it doesn't have */
export function pickInOrder(codes: string[], all: ListItem[]): ListItem[] {
  const byId = new Map(all.map((item) => [item.id, item]));
  return codes.flatMap((code) => byId.get(code) ?? []);
}
