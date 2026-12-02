// Works out whether a query names a film, a person, or both, so search can pull in
// related results (a film's cast and crew, a person's films).

/** Lowercase, strip accents and punctuation: "Amélie!" -> "amelie" */
export function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * How well a name matches the query, from 0 (no match) to 1 (exact).
 * Prefix matches score high so half-typed queries ("christopher nol") still count.
 */
export function nameMatchScore(name: string | undefined, query: string): number {
  const n = normalise(name ?? "");
  const q = normalise(query);
  if (!n || !q) return 0;
  if (n === q) return 1;
  if (n.startsWith(q)) return 0.75;
  // Every query word starts a word in the name: "nolan" -> "Christopher Nolan"
  const nameWords = n.split(" ");
  if (q.split(" ").every((word) => nameWords.some((nameWord) => nameWord.startsWith(word)))) return 0.6;
  return 0;
}

interface Scored<T> {
  item: T;
  score: number;
  /** Name match weighted by popularity, so a famous partial match ("nolan" -> Christopher
   * Nolan) beats an obscure exact one (an unknown actor credited as just "Nolan") */
  strength: number;
}

/**
 * Film titles must start with the query: a word mid-title is usually a documentary
 * ("Interstellar: Nolan's Odyssey"). People can match on any name ("nolan").
 */
const MIN_MOVIE_SCORE = 0.75;
const MIN_PERSON_SCORE = 0.6;
/**
 * A non-exact match must be at least this popular (TMDB popularity; Christopher Nolan
 * is ~9). Keeps half-typed queries ("inter") from expanding obscure partial matches.
 */
const MIN_LOOSE_POPULARITY = 1.5;

function strengthOf(score: number, popularity: number): number {
  return score * Math.log1p(Math.max(popularity, 0));
}

/** The strongest name match among items that match well enough */
function bestMatch<T extends { popularity: number }>(
  items: T[],
  names: (item: T) => (string | undefined)[],
  query: string,
  minScore: number,
): Scored<T> | null {
  let best: Scored<T> | null = null;
  for (const item of items) {
    const score = Math.max(...names(item).map((name) => nameMatchScore(name, query)));
    if (score < minScore) continue;
    if (score < 1 && item.popularity < MIN_LOOSE_POPULARITY) continue;
    const strength = strengthOf(score, item.popularity);
    if (!best || strength > best.strength) best = { item, score, strength };
  }
  return best;
}

export interface SearchIntent<M, P> {
  movie: M | null;
  person: P | null;
  /** Which one the query most likely meant, when both are set */
  primary: "movie" | "person" | null;
}

/** The weaker side is kept only if it matches the name as well and is at least this strong */
const SECONDARY_STRENGTH_RATIO = 0.3;

export function detectIntent<
  M extends { popularity: number; title: string; original_title?: string },
  P extends { popularity: number; name: string; original_name?: string },
>(query: string, movies: M[], people: P[]): SearchIntent<M, P> {
  const movie = bestMatch(movies, (m) => [m.title, m.original_title], query, MIN_MOVIE_SCORE);
  const person = bestMatch(people, (p) => [p.name, p.original_name], query, MIN_PERSON_SCORE);
  if (!movie || !person) {
    return {
      movie: movie?.item ?? null,
      person: person?.item ?? null,
      primary: movie ? "movie" : person ? "person" : null,
    };
  }

  // Both matched: keep the stronger, and the other only if it's an equally good name
  // match and not far less popular ("Madonna" the singer and a film of that name).
  const [primary, secondary] = movie.strength >= person.strength ? [movie, person] : [person, movie];
  const keepSecondary =
    secondary.score >= primary.score && secondary.strength >= primary.strength * SECONDARY_STRENGTH_RATIO;

  return {
    movie: primary === movie || keepSecondary ? movie.item : null,
    person: primary === person || keepSecondary ? person.item : null,
    primary: primary === movie ? "movie" : "person",
  };
}
