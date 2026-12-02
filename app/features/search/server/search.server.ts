import { AppError } from "~/shared/errors";
import type { PaginationInterface } from "~/interfaces/pagination";
import type { TmdbMovieSummaryInterface } from "~/interfaces/tmdb/movie/summary";
import type { PersonSummaryForInterface } from "~/interfaces/tmdb/people/summary";
import { TMDB_API_BASE_URL, TMDB_API_OPTIONS } from "~/utils/services/external/tmdb/config";
import type { GlobalSearchResult, MovieExpansion, PersonExpansion, RelatedPerson, TopicExpansion } from "../types";
import { detectIntent } from "./intent.server";
import { detectGenre, detectKeyword, titleBeatsTopic, type SearchTopic } from "./topic.server";

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const qs = new URLSearchParams({ language: "en-US", ...params });
  const res = await fetch(`${TMDB_API_BASE_URL}${path}?${qs}`, TMDB_API_OPTIONS);
  if (!res.ok) {
    throw new AppError(`TMDB ${path} failed with ${res.status}`, { code: "TMDB_ERROR", status: 502 });
  }
  return res.json();
}

function emptyPage<T>(): PaginationInterface<T> {
  return { page: 1, results: [], total_pages: 0, total_results: 0 };
}

function searchTmdb<T>(type: string, query: string): Promise<PaginationInterface<T>> {
  return tmdb<PaginationInterface<T>>(`/search/${type}`, { query, include_adult: "false", page: "1" });
}

/** One section failing (or TMDB timing out) shouldn't blank the whole results page */
async function orEmpty<T>(label: string, request: Promise<PaginationInterface<T>>): Promise<PaginationInterface<T>> {
  try {
    const page = await request;
    return { ...page, results: page.results ?? [] };
  } catch (error) {
    console.error(`Search: ${label} failed`, error);
    return emptyPage();
  }
}

async function orNull<T>(label: string, request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    console.error(`Search: ${label} failed`, error);
    return null;
  }
}

// --- Film -> its people ----------------------------------------------------

interface MovieCredits {
  cast: { id: number; name: string; profile_path: string | null; popularity: number; character: string; order: number }[];
  crew: { id: number; name: string; profile_path: string | null; popularity: number; job: string }[];
}

/** Crew jobs worth showing, in display order, with the label to show */
const CREW_ROLES: [job: string, label: string][] = [
  ["Director", "Director"],
  ["Screenplay", "Writer"],
  ["Writer", "Writer"],
  ["Novel", "Novel"],
  ["Original Music Composer", "Composer"],
  ["Director of Photography", "Cinematographer"],
];
const CAST_LIMIT = 8;
const RELATED_PEOPLE_LIMIT = 14;

async function expandMovie(movie: TmdbMovieSummaryInterface): Promise<MovieExpansion> {
  const credits = await tmdb<MovieCredits>(`/movie/${movie.id}/credits`);
  const people = new Map<number, RelatedPerson>();

  const add = (person: Omit<RelatedPerson, "roles">, role: string) => {
    const existing = people.get(person.id);
    if (existing) {
      if (!existing.roles.includes(role)) existing.roles.push(role);
      return;
    }
    people.set(person.id, { id: person.id, name: person.name, profile_path: person.profile_path, popularity: person.popularity, roles: [role] });
  };

  for (const [job, label] of CREW_ROLES) {
    for (const member of credits.crew ?? []) {
      if (member.job === job) add(member, label);
    }
  }
  for (const member of [...(credits.cast ?? [])].sort((a, b) => a.order - b.order).slice(0, CAST_LIMIT)) {
    add(member, member.character || "Cast");
  }

  return { movie, people: [...people.values()].slice(0, RELATED_PEOPLE_LIMIT) };
}

// --- Person -> their films -------------------------------------------------

type CreditedMovie = TmdbMovieSummaryInterface;
interface PersonMovieCredits {
  cast: (CreditedMovie & { character: string })[];
  crew: (CreditedMovie & { job: string; department: string })[];
}

/** How to label someone by the department TMDB says they're known for */
const DEPARTMENT_ROLES: Record<string, string> = {
  Acting: "Actor",
  Directing: "Director",
  Writing: "Writer",
  Production: "Producer",
  Sound: "Composer",
  Camera: "Cinematographer",
  Editing: "Editor",
};
const PERSON_FILMS_LIMIT = 20;

async function expandPerson(person: PersonSummaryForInterface): Promise<PersonExpansion> {
  const credits = await tmdb<PersonMovieCredits>(`/person/${person.id}/movie_credits`);
  const cast = credits.cast ?? [];
  const crew = credits.crew ?? [];
  const department = person.known_for_department;

  // Credits in the job they're known for: a director's films, not the ones they cameo in
  let films: CreditedMovie[] =
    department === "Acting" ? cast
    : department === "Directing" ? crew.filter((credit) => credit.job === "Director")
    : crew.filter((credit) => credit.department === department);
  if (films.length === 0) films = [...cast, ...crew];

  // Someone can hold several jobs on one film (writer and director), so dedupe by film
  const seen = new Set<number>();
  const unique = films.filter((film) => {
    if (seen.has(film.id) || !film.poster_path) return false;
    seen.add(film.id);
    return true;
  });

  // Strip credit fields (character, job...) so each film is a plain movie summary
  const ranked = unique
    .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
    .slice(0, PERSON_FILMS_LIMIT)
    .map(({ id, title, original_title, overview, poster_path, backdrop_path, release_date, popularity, vote_average, vote_count, genre_ids, adult, original_language, video }) => ({
      id, title, original_title, overview, poster_path, backdrop_path, release_date, popularity,
      vote_average, vote_count, genre_ids, adult, original_language, video,
    }) as TmdbMovieSummaryInterface);

  return { person, role: DEPARTMENT_ROLES[department] ?? department, films: ranked };
}

// --- Genre / keyword -> popular films ----------------------------------------

/** Leaves out obscure films whose popularity is a blip, without hiding this week's releases */
const TOPIC_MIN_VOTES = "100";
/** A keyword with fewer known films than this isn't worth a section */
const TOPIC_MIN_FILMS = 6;

async function expandTopic(topic: SearchTopic): Promise<TopicExpansion | null> {
  const page = await tmdb<PaginationInterface<TmdbMovieSummaryInterface>>("/discover/movie", {
    [topic.kind === "genre" ? "with_genres" : "with_keywords"]: String(topic.id),
    sort_by: "popularity.desc",
    "vote_count.gte": TOPIC_MIN_VOTES,
    include_adult: "false",
    page: "1",
  });
  const films = (page.results ?? []).filter((film) => film.poster_path);
  if (films.length < TOPIC_MIN_FILMS) return null;
  return { ...topic, films, total: page.total_results ?? films.length };
}

// --- Global search -----------------------------------------------------------

/**
 * Name search across TMDB, plus related results: searching a film also returns
 * its cast and crew, searching a person also returns their films, and searching a
 * genre or keyword ("horror", "heist") also returns popular films in it.
 */
export async function globalSearch(rawQuery: string): Promise<GlobalSearchResult> {
  const query = rawQuery.trim();
  if (!query) {
    return {
      query,
      movies: emptyPage(), tv: emptyPage(), keywords: emptyPage(), people: emptyPage(),
      collections: emptyPage(), companies: emptyPage(),
      related: { movie: null, person: null, topic: null, primary: null },
    };
  }

  // A genre is known from the query alone, so fetch its films alongside the name searches
  const genre = detectGenre(query);
  const genreTopicRequest = genre ? orNull("genre films", expandTopic(genre)) : Promise.resolve(null);

  const [movies, tv, keywords, people, collections, companies] = await Promise.all([
    orEmpty("movies", searchTmdb<GlobalSearchResult["movies"]["results"][number]>("movie", query)),
    orEmpty("tv", searchTmdb<GlobalSearchResult["tv"]["results"][number]>("tv", query)),
    orEmpty("keywords", searchTmdb<GlobalSearchResult["keywords"]["results"][number]>("keyword", query)),
    orEmpty("people", searchTmdb<GlobalSearchResult["people"]["results"][number]>("person", query)),
    orEmpty("collections", searchTmdb<GlobalSearchResult["collections"]["results"][number]>("collection", query)),
    orEmpty("companies", searchTmdb<GlobalSearchResult["companies"]["results"][number]>("company", query)),
  ]);

  // Not a genre: maybe a keyword ("heist", "zombie")
  const keyword = genre ? null : detectKeyword(query, keywords.results);

  // When the query is a topic, only a well-known film with exactly that title counts as
  // "the film they meant" ("Heist" yes, "#Horror" no); otherwise it's the topic.
  const intent = detectIntent(query, movies.results, people.results);
  const isTopic = Boolean(genre || keyword);
  const namedMovie = intent.movie && (!isTopic || titleBeatsTopic(intent.movie, query)) ? intent.movie : null;

  // Second round trip, only for what the query matched (at most three calls)
  const [movie, person, topic] = await Promise.all([
    namedMovie ? orNull("film credits", expandMovie(namedMovie)) : null,
    intent.person ? orNull("person films", expandPerson(intent.person)) : null,
    keyword ? orNull("keyword films", expandTopic(keyword)) : genreTopicRequest,
  ]);

  const primary = intent.primary === "movie" && !namedMovie ? (intent.person ? "person" : null) : intent.primary;
  return { query, movies, tv, keywords, people, collections, companies, related: { movie, person, topic, primary } };
}
