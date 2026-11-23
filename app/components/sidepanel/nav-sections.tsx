import { ReactNode } from "react";
import { Session } from "@supabase/supabase-js";
import { IoLibrary } from "react-icons/io5";
import { LiaCompass } from "react-icons/lia";
import { CountriesInterface, LanguagesInterface } from "~/interfaces/tmdb/configuration";
import { GenreInterface } from "~/interfaces/tmdb/genre";
import { FullProviderInterface } from "~/interfaces/tmdb/provider";
import { PersonSummaryForInterface } from "~/interfaces/tmdb/people/summary";
import { WatchlistInterface } from "~/interfaces/watchlist";
import type { StreamingSettings } from "~/features/streaming";
import { DiscoverNav, type GenreCard } from "~/features/discover";
import LibraryNavSection from "./sections/library-nav-section";

interface RequestFilterProps {
  key: string,
  type: string,
  name?: string[],
  value: number | string
}

export interface FilterOptionsProps {
  genres: GenreInterface[], 
  providers: FullProviderInterface[], 
  people: PersonSummaryForInterface[], 
  regions: CountriesInterface[], 
  languages: LanguagesInterface[]
  defaults?: RequestFilterProps[]
  sort_by?: string
  /** Genres with backdrops, for the Discover genre cards */
  genreCards?: GenreCard[]
  watchlists?: WatchlistInterface[]
  /** The user's saved services; null when signed out */
  streaming?: StreamingSettings | null
}

export interface NavSection {
  label: string;
  /** Short label for the mobile bottom bar */
  tabLabel: string;
  value: string;
  description: string;
  icon: ReactNode;
  color: { default: string; hover: string };
  content: ReactNode;
}

/** The app's main navigation, shown as the desktop side panel and the mobile bottom bar */
export function getNavSections(filters: FilterOptionsProps, session: Session | null): NavSection[] {
  return [
    {
      label: "Discover",
      tabLabel: "Discover",
      value: "discover",
      description: "Explore with filters, AI or by genre",
      icon: <LiaCompass color="orange" size={20} />, 
      color: {
        default: "orange.900/30",
        hover: "orange.900/80",
      },
      content: <DiscoverNav genres={filters.genreCards || []} />
    },
    ...(session ? [{
      label: "Your Stuff",
      tabLabel: "Library",
      value: "library",
      description: "Your watchlist, collections, and more",
      icon: <IoLibrary color="orange" size={20} />,
      color: {
        default: "blue.900/30",
        hover: "blue.900/80",
      },
      content: <LibraryNavSection watchlists={filters.watchlists || []} />
    }] : []),
  ];
}
