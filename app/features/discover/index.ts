// Public client-safe API of the discover feature. Import from "~/features/discover" only.
export { DiscoverProvider, useDiscover } from "./context";
export { default as CriteriaBar } from "./components/criteria-bar";
export { default as DiscoverNav } from "./components/discover-nav";
export { default as DiscoverSheet, SheetBody, SheetFooter } from "./components/discover-sheet";
export { default as FilterDiscovery } from "./components/filter-discovery";
export { default as GenreGrid } from "./components/genre-grid";
export { default as PremiumBadge } from "./components/premium-badge";
export { discoverKeys, useFilmCount } from "./queries";
export {
  DEFAULT_SORT,
  RESULTS_PATH,
  describeResults,
  encodeFilters,
  genreFilter,
  genreResultsPath,
  refinedResultsPath,
  resultsPath,
} from "./links";
export type { DiscoverFilter, DiscoverMode, FilterOptions, GenreCard } from "./types";
