// Works out whether a query names a genre or a TMDB keyword ("horror", "heist"), so
// search can show popular films about it, not just films with the word in the title.

import { normalise } from "./intent.server";

export interface SearchTopic {
  kind: "genre" | "keyword";
  /** TMDB genre or keyword id */
  id: number;
  name: string;
}

/** TMDB's movie genres. Their ids have been stable for years, so they're not fetched per search. */
const MOVIE_GENRES: [id: number, name: string][] = [
  [28, "Action"], [12, "Adventure"], [16, "Animation"], [35, "Comedy"], [80, "Crime"],
  [99, "Documentary"], [18, "Drama"], [10751, "Family"], [14, "Fantasy"], [36, "History"],
  [27, "Horror"], [10402, "Music"], [9648, "Mystery"], [10749, "Romance"], [878, "Science Fiction"],
  [53, "Thriller"], [10752, "War"], [37, "Western"],
];

/** Other ways people type a genre, already normalised */
const GENRE_ALIASES: Record<string, number> = {
  "sci fi": 878, scifi: 878,
  animated: 16, cartoon: 16, anime: 16,
  musical: 10402,
  romantic: 10749,
  historical: 36,
};

const GENRES_BY_NAME = new Map<string, number>([
  ...MOVIE_GENRES.map(([id, name]) => [normalise(name), id] as [string, number]),
  ...Object.entries(GENRE_ALIASES),
]);
const GENRE_NAMES = new Map(MOVIE_GENRES);

/** "horror movies" -> "horror", "sci-fi films" -> "sci fi" */
function stripMediaWord(query: string): string {
  return query.replace(/\s+(movies?|films?)$/, "").trim();
}

/** "westerns" -> "western", "comedies" -> "comedy" */
function singular(word: string): string {
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** The forms of the query worth looking up, most literal first */
function candidates(query: string): string[] {
  const q = normalise(query);
  const bare = stripMediaWord(q);
  return [...new Set([q, bare, singular(bare)])].filter(Boolean);
}

/** A genre the query names; needs no TMDB call, so search can start on it straight away */
export function detectGenre(query: string): SearchTopic | null {
  for (const form of candidates(query)) {
    const id = GENRES_BY_NAME.get(form);
    if (id) return { kind: "genre", id, name: GENRE_NAMES.get(id)! };
  }
  return null;
}

/** A keyword whose name is exactly the query ("heist"); keyword search also returns "bank heist" etc. */
export function detectKeyword(query: string, keywords: { id: number; name: string }[]): SearchTopic | null {
  for (const form of candidates(query)) {
    const match = keywords.find((keyword) => normalise(keyword.name) === form);
    if (match) return { kind: "keyword", id: match.id, name: match.name };
  }
  return null;
}

/**
 * When the query is also a topic, a film titled exactly the query is only the top result if
 * it's this well known (TMDB votes). "Heist" (2001, ~700 votes) qualifies for "heist";
 * "#Horror" (2015, ~200) shouldn't be the top result for "horror".
 */
const TOPIC_TITLE_MIN_VOTES = 300;

export function titleBeatsTopic(movie: { title: string; original_title?: string; vote_count?: number }, query: string): boolean {
  const forms = candidates(query);
  const named = [movie.title, movie.original_title].some((title) => forms.includes(normalise(title ?? "")));
  return named && (movie.vote_count ?? 0) >= TOPIC_TITLE_MIN_VOTES;
}
