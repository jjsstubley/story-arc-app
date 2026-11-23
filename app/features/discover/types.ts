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
