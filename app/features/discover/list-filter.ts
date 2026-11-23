import type { DiscoverFilter, ListItem } from "./types";

/**
 * List filters store names and values side by side: `name[i]` labels the
 * i-th id (or ISO code) in `value`. Ids are joined with "," (all of these)
 * or "|" (any of these). TMDB doesn't honour a mix of the two (it drops
 * part of the expression), so a list is one or the other.
 */
export function listItems(filter?: DiscoverFilter): ListItem[] {
  if (!filter) return [];
  const ids = String(filter.value).split(/[,|]/).filter(Boolean);
  const names = filter.name ?? [];
  return ids.map((id, i) => ({ id, name: names.length === ids.length ? names[i] : id }));
}

export function matchesAny(filter: DiscoverFilter | undefined, defaultAny: boolean): boolean {
  const value = String(filter?.value ?? "");
  if (value.includes("|")) return true;
  if (value.includes(",")) return false;
  return defaultAny;
}

/** The filter for these items; no items means "remove it" (see withKeyFilter) */
export function buildListFilter(key: string, type: string, items: ListItem[], any: boolean): DiscoverFilter {
  return { key, type, name: items.map((item) => item.name), value: items.map((item) => item.id).join(any ? "|" : ",") };
}

/** The filter keeping only the items `keep` accepts, in the same all/any mode; none left means "remove it" */
export function filterListItems(filter: DiscoverFilter, keep: (item: ListItem) => boolean): DiscoverFilter {
  return buildListFilter(filter.key, filter.type, listItems(filter).filter(keep), matchesAny(filter, true));
}
