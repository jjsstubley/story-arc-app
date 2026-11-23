/** The AI discovery results page. The URL holds the whole search, so refining and reloading are just links. */
export const AI_PATH = "/discover/ai";
export const MAX_QUERY_LENGTH = 300;
export const MAX_REFINEMENTS = 5;

export interface AiSearch {
  query: string;
  refinements: string[];
}

export function aiDiscoveryPath(query: string, refinements: string[] = []): string {
  const params = new URLSearchParams({ q: query });
  refinements.forEach((refinement) => params.append("r", refinement));
  return `${AI_PATH}?${params}`;
}

export function readAiSearch(params: URLSearchParams): AiSearch {
  const clean = (value: string) => value.trim().slice(0, MAX_QUERY_LENGTH);
  return {
    query: clean(params.get("q") ?? ""),
    refinements: params.getAll("r").map(clean).filter(Boolean).slice(0, MAX_REFINEMENTS),
  };
}

/** What's sent to the existing suggestions service: the description, then each refinement in order */
export function composeAiQuery({ query, refinements }: AiSearch): string {
  if (refinements.length === 0) return query;
  return `${query}. Refined: ${refinements.join("; ")}`;
}
