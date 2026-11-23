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
import { DiscoverNav, DiscoverPanel, type GenreCard } from "~/features/discover";
import LibraryNavSection, { TasteLink } from "./sections/library-nav-section";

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
  /** Contents of the mobile bottom sheet */
  content: ReactNode;
  /** The desktop side panel's card for this section */
  panel: {
    content: ReactNode;
    /** Shown beside the card's heading */
    action?: ReactNode;
    /** Take the panel's spare height (the content then scrolls inside) */
    fill?: boolean;
  };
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
      content: <DiscoverNav genres={filters.genreCards || []} />,
      // Signed out there's no library below, so genres get the room
      panel: {
        content: <DiscoverPanel genres={filters.genreCards || []} layout={session ? "strip" : "grid"} />,
        fill: !session,
      },
    },
    ...(session ? [{
      label: "Your library",
      tabLabel: "Library",
      value: "library",
      description: "Your watchlist, collections, and more",
      icon: <IoLibrary color="orange" size={20} />,
      content: <LibraryNavSection watchlists={filters.watchlists || []} />,
      panel: {
        content: <LibraryNavSection watchlists={filters.watchlists || []} fill showTasteLink={false} />,
        action: <TasteLink />,
        fill: true,
      },
    }] : []),
  ];
}
