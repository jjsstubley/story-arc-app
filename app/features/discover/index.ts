// Public client-safe API of the discover feature. Import from "~/features/discover" only.
export { DiscoverProvider, useDiscover } from "./context";
export { default as CriteriaBar } from "./components/criteria-bar";
export { default as DiscoverNav } from "./components/discover-nav";
export { default as DiscoverPanel } from "./components/discover-panel";
export { default as DiscoverSheet, SheetBody, SheetFooter } from "./components/discover-sheet";
export { default as FilterDiscovery } from "./components/filter-discovery";
export { default as GenreGrid } from "./components/genre-grid";
export { default as HideWatchedSwitch } from "./components/hide-watched-switch";
export { default as AiDiscoveryView } from "./components/ai-discovery-view";
export { default as AiPrompt } from "./components/ai-prompt";
export { discoverKeys, useFilmCount } from "./queries";
export { AI_PATH, aiDiscoveryPath, readAiSearch, type AiSearch } from "./ai";
export { TASTE_SORT, WATCHED_PARAM, effectiveSort, parseHideWatched, withHideWatched } from "./results";
export {
  DEFAULT_SORT,
  RESULTS_PATH,
  describeResults,
  encodeFilters,
  genreFilter,
  genreResultsPath,
  keywordFilter,
  refinedResultsPath,
  resultsPath,
} from "./links";
export type { DiscoverFilter, DiscoverMode, FilterOptions, GenreCard } from "./types";
