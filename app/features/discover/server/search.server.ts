import { ValidationError } from "~/shared/errors";
import {
  getCompaniesBySearchQuery,
  getKeywordBySearchQuery,
  getPersonBySearchQuery,
} from "~/utils/services/external/tmdb/search";
import type { ListItem, SearchKind } from "../types";

const KINDS: SearchKind[] = ["keyword", "company", "person"];
const LIMIT = 8;

export function parseSearchKind(value: string | null): SearchKind {
  if (value && (KINDS as string[]).includes(value)) return value as SearchKind;
  throw new ValidationError("Choose what to search for.", "INVALID_SEARCH_KIND");
}

interface TmdbResult { id: number; name: string; profile_path?: string | null; known_for_department?: string; origin_country?: string }

/** TMDB keywords, companies or people matching `query`, for the filter dialog's search boxes */
export async function searchFilterItems(kind: SearchKind, query: string): Promise<ListItem[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const search = kind === "keyword" ? getKeywordBySearchQuery : kind === "company" ? getCompaniesBySearchQuery : getPersonBySearchQuery;
  const data = await search({ query: q, page: 1 });
  if (!Array.isArray(data?.results)) throw new Error(`TMDB ${kind} search returned no results array`);

  return (data.results as TmdbResult[]).slice(0, LIMIT).map((result) => ({
    id: String(result.id),
    name: result.name,
    image: kind === "person" ? result.profile_path ?? null : undefined,
    detail: kind === "person" ? result.known_for_department : kind === "company" ? result.origin_country || undefined : undefined,
  }));
}
