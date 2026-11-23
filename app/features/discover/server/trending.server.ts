import { getMovieDetailsById } from "~/utils/services/external/tmdb/movies";
import { getTrendingMovies } from "~/utils/services/external/tmdb/trending";
import type { ListItem, TrendingPicks } from "../types";

const FILMS = 20;
const PER_ROLE = 8;
const TTL_MS = 6 * 60 * 60 * 1000;

// TMDB keywords that describe the release, not the story
const KEYWORD_BLOCKLIST = new Set([
  "duringcreditsstinger", "aftercreditsstinger", "woman director", "sequel", "prequel", "remake",
  "live action remake", "3d", "imax", "based on comic", "based on video game", "anime", "short film", "fiction",
]);
const WRITER_JOBS = new Set(["Screenplay", "Writer", "Story"]);
const COMPOSER_JOBS = new Set(["Original Music Composer", "Music"]);

interface CrewMember { id: number; name: string; job: string; profile_path: string | null }
interface FilmDetails {
  credits?: { crew?: CrewMember[] };
  keywords?: { keywords?: { id: number; name: string }[] };
}

/** Counts how many films each item appears in; ties keep the order of the more-trending film */
class Tally {
  private counts = new Map<string, { item: ListItem; count: number; order: number }>();
  add(item: ListItem) {
    const entry = this.counts.get(item.id);
    if (entry) entry.count += 1;
    else this.counts.set(item.id, { item, count: 1, order: this.counts.size });
  }
  top(limit: number, minCount = 1): ListItem[] {
    return [...this.counts.values()]
      .filter((entry) => entry.count >= minCount)
      .sort((a, b) => b.count - a.count || a.order - b.order)
      .slice(0, limit)
      .map((entry) => entry.item);
  }
}

async function buildPicks(): Promise<TrendingPicks> {
  const trending = await getTrendingMovies({ time: "week" });
  const films: { id: number }[] = Array.isArray(trending?.results) ? trending.results.slice(0, FILMS) : [];
  if (films.length === 0) throw new Error("TMDB trending returned no films");

  const details = (await Promise.all(
    films.map((film) => getMovieDetailsById({ movie_id: film.id, append_to_response: ["credits", "keywords"] }).catch(() => null))
  )) as (FilmDetails | null)[];

  const directors = new Tally();
  const writers = new Tally();
  const composers = new Tally();
  const keywords = new Tally();

  for (const film of details) {
    // A person can hold several jobs on one film; count them once per role per film
    const seen = new Set<string>();
    for (const member of film?.credits?.crew ?? []) {
      const role = member.job === "Director" ? directors : WRITER_JOBS.has(member.job) ? writers : COMPOSER_JOBS.has(member.job) ? composers : null;
      if (!role) continue;
      const key = `${member.job === "Director" ? "d" : WRITER_JOBS.has(member.job) ? "w" : "c"}:${member.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      role.add({ id: String(member.id), name: member.name, image: member.profile_path });
    }
    for (const keyword of film?.keywords?.keywords ?? []) {
      if (!KEYWORD_BLOCKLIST.has(keyword.name.toLowerCase())) keywords.add({ id: String(keyword.id), name: keyword.name });
    }
  }

  return {
    directors: directors.top(PER_ROLE),
    writers: writers.top(PER_ROLE),
    composers: composers.top(PER_ROLE),
    // A keyword on just one trending film is noise
    keywords: keywords.top(PER_ROLE, 2),
  };
}

let cached: { at: number; picks: TrendingPicks } | null = null;
let pending: Promise<TrendingPicks> | null = null;

/**
 * Directors, writers, composers and keywords behind this week's trending
 * films. About 20 TMDB calls, so the result is kept in memory for six hours
 * and concurrent requests share one build.
 */
export async function getTrendingPicks(): Promise<TrendingPicks> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.picks;
  pending ??= buildPicks()
    .then((picks) => {
      cached = { at: Date.now(), picks };
      return picks;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}
