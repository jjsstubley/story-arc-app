import type { StreamingSettings } from "~/features/streaming";
import type { CountriesInterface, LanguagesInterface } from "~/interfaces/tmdb/configuration";
import type { PersonSummaryForInterface } from "~/interfaces/tmdb/people/summary";
import type { FullProviderInterface } from "~/interfaces/tmdb/provider";

/** A TMDB movie genre with the backdrop chosen for it in the `genres` table */
export interface GenreCard {
  /** TMDB genre id */
  id: number;
  name: string;
  backdropPath: string | null;
}

/** One criterion in a filter search; the same shape the filter panel writes to `?filters=` */
export interface DiscoverFilter {
  key: string;
  type: string;
  name?: string[];
  value: number | string;
  disabled?: boolean;
}

/** What the Discover dialog is showing */
export type DiscoverMode = "filters" | "ai";

/** What the filter dialog offers; loaded once by the layout */
export interface FilterOptions {
  genres: { id: number; name: string }[];
  providers: FullProviderInterface[];
  people: PersonSummaryForInterface[];
  regions: CountriesInterface[];
  languages: LanguagesInterface[];
  /** The user's saved services; null or absent when signed out */
  streaming?: StreamingSettings | null;
}

/** One pickable value in a list filter: a TMDB id (as a string) or an ISO code */
export interface ListItem {
  id: string;
  name: string;
  /** TMDB image path: a person's photo or a provider's logo */
  image?: string | null;
  /** Shown in search results, e.g. a person's department */
  detail?: string;
}

/** What the filter dialog's TMDB search boxes look up */
export type SearchKind = "keyword" | "company" | "person";

/** Suggestions drawn from this week's trending films */
export interface TrendingPicks {
  directors: ListItem[];
  writers: ListItem[];
  composers: ListItem[];
  keywords: ListItem[];
}
