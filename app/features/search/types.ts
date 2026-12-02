import type { PaginationInterface } from "~/interfaces/pagination";
import type { CompanyInterface } from "~/interfaces/tmdb/company";
import type { KeywordItemInterface } from "~/interfaces/tmdb/keywords";
import type { TmdbMovieSummaryInterface } from "~/interfaces/tmdb/movie/summary";
import type { PersonSummaryForInterface } from "~/interfaces/tmdb/people/summary";
import type { TmdbCollectionsInterface } from "~/interfaces/tmdb/tmdb-collections";
import type { TmdbTVSeriesSummaryInterface } from "~/interfaces/tmdb/tv/series/summary";

/** A person linked to the film the user searched for, with what they did on it */
export interface RelatedPerson {
  id: number;
  name: string;
  profile_path: string | null;
  popularity: number;
  /** e.g. ["Director", "Writer"] or ["Cooper"] for cast */
  roles: string[];
}

/** The query looked like a film: its key cast and crew */
export interface MovieExpansion {
  movie: TmdbMovieSummaryInterface;
  people: RelatedPerson[];
}

/** The query looked like a person: the films they're known for */
export interface PersonExpansion {
  person: PersonSummaryForInterface;
  /** What they're credited as in `films`, e.g. "Director" or "Actor" */
  role: string;
  films: TmdbMovieSummaryInterface[];
}

/** The query named a genre or keyword: popular films in it */
export interface TopicExpansion {
  kind: "genre" | "keyword";
  /** TMDB genre or keyword id */
  id: number;
  name: string;
  /** Most popular first; TMDB popularity tracks recent activity, so new hits rise to the top */
  films: TmdbMovieSummaryInterface[];
  /** How many films TMDB has in total, for "See all" */
  total: number;
}

export interface GlobalSearchResult {
  query: string;
  movies: PaginationInterface<TmdbMovieSummaryInterface>;
  tv: PaginationInterface<TmdbTVSeriesSummaryInterface>;
  keywords: PaginationInterface<KeywordItemInterface>;
  people: PaginationInterface<PersonSummaryForInterface>;
  collections: PaginationInterface<TmdbCollectionsInterface>;
  companies: PaginationInterface<CompanyInterface>;
  /** Results pulled in because of what the query matched, not by name */
  related: {
    movie: MovieExpansion | null;
    person: PersonExpansion | null;
    /** Popular films in the genre or keyword the query named ("horror", "heist") */
    topic: TopicExpansion | null;
    /** Which of the two the query most likely meant */
    primary: "movie" | "person" | null;
  };
}
