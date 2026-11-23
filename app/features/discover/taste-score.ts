// "Best for me": how well a film fits the user's taste preferences. Pure, so
// it's easy to test and tune. Higher is better; scores only compare films
// within one result pool.

export interface ScorableFilm {
  id: number;
  genre_ids?: number[];
  original_language?: string;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
}

/** What a film's story profile adds, when it has one */
export interface ScorableProfile {
  arc_type: string;
  /** Story axes keyed like the preferences ("ending", "pacing"...), each -2..2 */
  axes: Record<string, number>;
  /** TMDB keyword names */
  keywords: string[];
}

export interface TastePrefsForScoring {
  favourite_genre_ids: number[];
  avoided_genre_ids: number[];
  /** "1970s" */
  eras: string[];
  languages: string[];
  story_axes: Record<string, number | undefined>;
  arc_types: string[];
  /** Keyword names, any case */
  keywords: string[];
}

const W = {
  favouriteGenre: 1.5,
  favouriteGenreCap: 3,
  avoidedGenre: -3,
  era: 1,
  language: 1,
  arc: 1.5,
  /** Story axes: from -AXES (opposite) to +AXES (identical) */
  axes: 1.5,
  keyword: 1,
  keywordCap: 2,
  /** Per rating point above 6.5, once enough people have voted */
  quality: 0.4,
  minVotesForQuality: 50,
  /** The pool's own order (popularity), so well-known films lead among equal fits */
  prior: 1,
} as const;

function decadeOf(date?: string): string | null {
  const year = parseInt(String(date ?? "").slice(0, 4), 10);
  return Number.isNaN(year) ? null : `${Math.floor(year / 10) * 10}s`;
}

/**
 * Scores one film. `rank` is its position in the pool (0 = most popular) and
 * `poolSize` the pool's length.
 */
export function tasteScore(
  film: ScorableFilm,
  prefs: TastePrefsForScoring,
  profile: ScorableProfile | null,
  rank: number,
  poolSize: number
): number {
  const genres = film.genre_ids ?? [];
  let score = 0;

  const favourites = genres.filter((id) => prefs.favourite_genre_ids.includes(id)).length;
  score += Math.min(favourites * W.favouriteGenre, W.favouriteGenreCap);
  score += genres.filter((id) => prefs.avoided_genre_ids.includes(id)).length * W.avoidedGenre;

  const decade = decadeOf(film.release_date);
  if (decade && prefs.eras.includes(decade)) score += W.era;
  if (film.original_language && prefs.languages.includes(film.original_language)) score += W.language;

  if (profile) {
    if (prefs.arc_types.includes(profile.arc_type)) score += W.arc;

    const axisKeys = Object.keys(prefs.story_axes).filter(
      (key) => typeof prefs.story_axes[key] === "number" && typeof profile.axes[key] === "number"
    );
    if (axisKeys.length > 0) {
      const gap = axisKeys.reduce((sum, key) => sum + Math.abs((prefs.story_axes[key] as number) - profile.axes[key]), 0) / axisKeys.length;
      // gap 0 -> +1, gap 2 -> 0, gap 4 -> -1
      score += W.axes * (1 - gap / 2);
    }

    const filmKeywords = new Set(profile.keywords.map((keyword) => keyword.toLowerCase()));
    const shared = prefs.keywords.filter((keyword) => filmKeywords.has(keyword.toLowerCase())).length;
    score += Math.min(shared * W.keyword, W.keywordCap);
  }

  if ((film.vote_count ?? 0) >= W.minVotesForQuality && typeof film.vote_average === "number") {
    score += (film.vote_average - 6.5) * W.quality;
  }

  score += W.prior * (1 - rank / Math.max(poolSize, 1));
  return score;
}

/** Whether there's anything personal to rank on; without it the order is quality and popularity only */
export function hasTastePrefs(prefs: TastePrefsForScoring): boolean {
  return (
    prefs.favourite_genre_ids.length + prefs.avoided_genre_ids.length + prefs.eras.length + prefs.languages.length +
      prefs.arc_types.length + prefs.keywords.length + Object.keys(prefs.story_axes).length > 0
  );
}
