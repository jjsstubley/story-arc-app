/**
 * TMDB image URLs with responsive `srcSet`s.
 *
 * TMDB already serves WebP to browsers that accept it (based on the Accept header), so there's
 * no need for <picture>; the win is letting the browser choose a width that fits the slot.
 */

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

/**
 * The sizes TMDB serves for each image type (from its /configuration endpoint), with their pixel
 * widths. Other sizes aren't guaranteed to exist. `h632` profiles are 632px tall at 2:3, so ~421px wide.
 */
const TMDB_SIZES = {
  backdrop: [["w300", 300], ["w780", 780], ["w1280", 1280]],
  poster: [["w92", 92], ["w154", 154], ["w185", 185], ["w342", 342], ["w500", 500], ["w780", 780]],
  profile: [["w45", 45], ["w185", 185], ["h632", 421]],
  still: [["w92", 92], ["w185", 185], ["w300", 300]],
  logo: [["w45", 45], ["w92", 92], ["w154", 154], ["w185", 185], ["w300", 300], ["w500", 500]],
} as const satisfies Record<string, ReadonlyArray<readonly [string, number]>>;

export type TmdbImageKind = keyof typeof TMDB_SIZES;

/**
 * Common `sizes` values for the app's layout. From `md` up the main content and the info panel
 * share the width with the side panel; below `md` both are full width.
 */
export const IMAGE_SIZES = {
  /** Heroes and backdrops in the main content panel. */
  main: "(min-width: 48em) 80vw, 100vw",
  /** Headers in the info panel (35-50% wide on desktop, a full-width drawer on phones). */
  infoPanel: "(min-width: 48em) 50vw, 100vw",
} as const;

/** One TMDB image URL. `path` is TMDB's file path, with or without its leading slash. */
export function tmdbImageUrl(path: string, size: string): string {
  return `${TMDB_IMAGE_BASE}/${size}/${path.replace(/^\/+/, "")}`;
}

/** A `srcSet` listing every size TMDB serves for this kind of image. */
export function tmdbSrcSet(path: string, kind: TmdbImageKind): string {
  return TMDB_SIZES[kind].map(([size, width]) => `${tmdbImageUrl(path, size)} ${width}w`).join(", ");
}

/**
 * `src`, `srcSet` and `sizes` props for an <img>/<Image>. `sizes` describes how wide the image is
 * drawn (e.g. `IMAGE_SIZES.main` or `"300px"`); the browser picks the smallest file that covers it
 * at the screen's pixel density. `src` is the largest size, for browsers without srcset support.
 * Returns `{}` when there's no path, so callers can spread it unconditionally.
 */
export function tmdbImage(path: string | null | undefined, kind: TmdbImageKind, sizes: string) {
  if (!path) return {};
  const largest = TMDB_SIZES[kind][TMDB_SIZES[kind].length - 1][0];
  return { src: tmdbImageUrl(path, largest), srcSet: tmdbSrcSet(path, kind), sizes };
}

/**
 * A `<link rel="preload">` meta descriptor matching `tmdbImage(path, kind, sizes)`, so the browser
 * preloads the same file the <img> will pick (a plain `href` preload would fetch a second copy).
 */
export function tmdbPreloadLink(
  path: string | null | undefined,
  kind: TmdbImageKind,
  sizes: string,
  { highPriority = false }: { highPriority?: boolean } = {},
) {
  const image = tmdbImage(path, kind, sizes);
  if (!image.src) return [];
  return [{
    tagName: "link", rel: "preload", as: "image", href: image.src, imageSrcSet: image.srcSet, imageSizes: image.sizes,
    // Lowercase: React 18 doesn't know `fetchPriority` and passes this through as the HTML attribute
    ...(highPriority ? { fetchpriority: "high" } : {}),
  }];
}
