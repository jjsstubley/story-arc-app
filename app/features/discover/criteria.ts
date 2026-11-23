import { namePeriod } from "./periods";
import { STORY_ARC_IDS } from "./suggestions";
import type { DiscoverFilter } from "./types";

/** One removable chip describing part of a search */
export interface Criterion {
  id: string;
  label: string;
  /** What kind of criterion this is, for screen readers and tooltips */
  kind: string;
  /** The filters with this criterion taken out */
  remove: (filters: DiscoverFilter[]) => DiscoverFilter[];
}

/** Range filters set as a gte/lte pair, grouped by `type` */
export const RANGE_TYPES = ["releaseYear", "ratingAvg", "ratingCount", "runtime"] as const;
export type RangeType = (typeof RANGE_TYPES)[number];

const KINDS: Record<string, string> = {
  with_genres: "Genre",
  without_genres: "Excluded genre",
  with_keywords: "Keyword",
  without_keywords: "Excluded keyword",
  with_cast: "Cast",
  with_crew: "Crew",
  with_companies: "Studio",
  without_companies: "Excluded studio",
  with_watch_providers: "Streaming on",
  with_origin_country: "Country",
  with_original_language: "Language",
};

const RANGE_KINDS: Record<RangeType, string> = {
  releaseYear: "Release period",
  ratingAvg: "Rating",
  ratingCount: "Number of votes",
  runtime: "Runtime",
};

export function isRangeType(type: string): type is RangeType {
  return (RANGE_TYPES as readonly string[]).includes(type);
}

export function rangeFilters(filters: DiscoverFilter[], type: RangeType): DiscoverFilter[] {
  return filters.filter((filter) => filter.type === type);
}

/** Replaces every filter of a range type */
export function withRange(filters: DiscoverFilter[], type: RangeType, values: DiscoverFilter[]): DiscoverFilter[] {
  return [...filters.filter((filter) => filter.type !== type), ...values];
}

/** Adds, replaces or (when it has no names) removes the filter for `next.key` */
export function withKeyFilter(filters: DiscoverFilter[], next: DiscoverFilter): DiscoverFilter[] {
  if (!next.name?.length) return filters.filter((filter) => filter.key !== next.key);
  const index = filters.findIndex((filter) => filter.key === next.key);
  if (index === -1) return [...filters, next];
  return filters.map((filter, i) => (i === index ? next : filter));
}

function bound(filters: DiscoverFilter[], suffix: ".gte" | ".lte"): number | null {
  const filter = filters.find((f) => f.key.endsWith(suffix));
  if (!filter) return null;
  const value = parseFloat(String(filter.value));
  return Number.isNaN(value) ? null : value;
}

function yearBound(filters: DiscoverFilter[], suffix: ".gte" | ".lte"): number | null {
  const filter = filters.find((f) => f.key.endsWith(suffix));
  if (!filter) return null;
  // Read "YYYY-MM-DD" as text: as a Date it's midnight UTC, which is the previous year west of UTC
  const year = parseInt(String(filter.value).slice(0, 4), 10);
  return Number.isNaN(year) ? null : year;
}

function formatNumber(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

export function currentDecade(): number {
  return Math.floor(new Date().getFullYear() / 10) * 10;
}

/** A short label for a range, e.g. "1990s", "Rated 7+", "90–120 min" */
export function describeRange(type: RangeType, filters: DiscoverFilter[]): string | null {
  if (type === "releaseYear") {
    const from = yearBound(filters, ".gte");
    const to = yearBound(filters, ".lte");
    if (from === null && to === null) return null;
    // An era or recent window by name; the slider's own ranges fall through to years
    const named = namePeriod(from, to);
    if (named) return named;
    if (from !== null && from % 10 === 0 && (to === from + 9 || (to === null && from === currentDecade()))) return `${from}s`;
    if (from !== null && to !== null) return from === to ? String(from) : `${from}–${to}`;
    if (from !== null) return `${from} onwards`;
    return `Before ${(to as number) + 1}`;
  }

  const min = bound(filters, ".gte");
  const max = bound(filters, ".lte");
  if (min === null && max === null) return null;

  if (type === "ratingAvg") {
    if (min !== null && max !== null) return `Rated ${formatNumber(min)}–${formatNumber(max)}`;
    return min !== null ? `Rated ${formatNumber(min)}+` : `Rated up to ${formatNumber(max as number)}`;
  }
  if (type === "ratingCount") {
    if (min !== null && max !== null) return `${formatNumber(min)}–${formatNumber(max)} votes`;
    return min !== null ? `${formatNumber(min)}+ votes` : `Up to ${formatNumber(max as number)} votes`;
  }
  if (min !== null && max !== null) return `${min}–${max} min`;
  return min !== null ? `Over ${min} min` : `Under ${max} min`;
}

/**
 * Takes the item at `index` out of a list filter. Names and ids line up in
 * order; ids are joined with "," (all of) or "|" (any of). If they don't line
 * up, the whole filter goes, which is never wrong, just broader.
 */
function withoutItem(filter: DiscoverFilter, index: number): DiscoverFilter | null {
  const names = filter.name ?? [];
  const parts = String(filter.value).split(/([,|])/);
  const ids = parts.filter((_, i) => i % 2 === 0);
  if (names.length <= 1 || ids.length !== names.length) return null;

  // parts alternate id, separator, id... Drop the id and one separator; between "a,b|c" keep the "|",
  // so dropping b leaves "a|c" rather than joining a's group to c's
  const at = index * 2;
  const next = [...parts];
  const before = next[at - 1];
  const after = next[at + 1];
  if (before && after) next.splice(at - 1, 3, before === "|" || after === "|" ? "|" : ",");
  else if (after) next.splice(at, 2);
  else next.splice(at - 1, 2);

  return { ...filter, name: names.filter((_, i) => i !== index), value: next.join("") };
}

function isExclusion(key: string): boolean {
  return key.startsWith("without_");
}

/** The chips for a search, in the order the criteria were added */
export function toCriteria(filters: DiscoverFilter[]): Criterion[] {
  const criteria: Criterion[] = [];
  const seenRanges = new Set<RangeType>();

  for (const filter of filters) {
    if (isRangeType(filter.type)) {
      const type = filter.type;
      if (seenRanges.has(type)) continue;
      seenRanges.add(type);
      const label = describeRange(type, rangeFilters(filters, type));
      if (!label) continue;
      criteria.push({ id: type, label, kind: RANGE_KINDS[type], remove: (all) => all.filter((f) => f.type !== type) });
      continue;
    }

    const names = filter.name ?? [];
    const ids = String(filter.value).split(/[,|]/);
    names.forEach((name, index) => {
      // Story arcs are keywords underneath, but read as their own kind of criterion
      const isArc = filter.key.endsWith("_keywords") && ids.length === names.length && STORY_ARC_IDS.has(ids[index]);
      criteria.push({
        id: `${filter.key}:${name}`,
        label: isExclusion(filter.key) ? `Not ${name}` : name,
        kind: isArc ? (isExclusion(filter.key) ? "Excluded story arc" : "Story arc") : KINDS[filter.key] ?? "Filter",
        remove: (all) =>
          all.flatMap((f) => {
            if (f.key !== filter.key) return [f];
            const rest = withoutItem(f, index);
            return rest ? [rest] : [];
          }),
      });
    });
  }

  return criteria;
}
