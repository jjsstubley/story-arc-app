// Public client-safe API of the discover feature. Import from "~/features/discover" only.
export { DiscoverProvider, useDiscover } from "./context";
export { default as DiscoverNav } from "./components/discover-nav";
export { default as DiscoverSheet } from "./components/discover-sheet";
export { default as GenreGrid } from "./components/genre-grid";
export { default as PremiumBadge } from "./components/premium-badge";
export { DEFAULT_SORT, RESULTS_PATH, describeResults, genreFilter, genreResultsPath, resultsPath } from "./links";
export type { DiscoverFilter, DiscoverMode, GenreCard } from "./types";
