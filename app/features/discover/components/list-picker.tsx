import { Skeleton, Stack, Text, Wrap } from "@chakra-ui/react";
import { buildListFilter, listItems, matchesAny } from "../list-filter";
import type { DiscoverFilter, ListItem, SearchKind } from "../types";
import ItemSearch from "./item-search";
import MatchToggle from "./match-toggle";
import Pill from "./pill";

export interface SuggestionRow {
  label?: string;
  items: ListItem[];
  /** Still loading: shows placeholder pills */
  loading?: boolean;
}

interface ListPickerProps {
  filterKey: string;
  type: string;
  filter?: DiscoverFilter;
  onChange: (filter: DiscoverFilter) => void;
  rows: SuggestionRow[];
  search?: { placeholder: string; source: { kind: SearchKind } | { items: ListItem[] } };
  /** Offer "All of these / Any of these" once two are picked */
  matchToggle?: boolean;
  /** For a new list: any ("|") or all (",") */
  defaultAny?: boolean;
  /** Values that can't be picked here, e.g. ones already left out */
  disabledIds?: string[];
  /** Picked values that belong to another section sharing this filter: kept, but not shown here */
  hiddenIds?: string[];
  palette?: string;
  imageStyle?: "person" | "logo";
}

/**
 * A list filter as pills: suggested values to toggle, anything else found
 * through search (shown first once picked), and the all/any switch.
 */
export default function ListPicker({
  filterKey, type, filter, onChange, rows, search, matchToggle, defaultAny = true, disabledIds = [], hiddenIds = [], palette, imageStyle,
}: ListPickerProps) {
  const selected = listItems(filter);
  const selectedIds = selected.map((item) => item.id);
  const any = matchesAny(filter, defaultAny);

  const set = (items: ListItem[], anyMode = any) => onChange(buildListFilter(filterKey, type, items, anyMode));
  const toggle = (item: ListItem) =>
    set(selectedIds.includes(item.id) ? selected.filter((s) => s.id !== item.id) : [...selected, item]);

  const suggested = new Set(rows.flatMap((row) => row.items.map((item) => item.id)));
  const extra = selected.filter((item) => !suggested.has(item.id) && !hiddenIds.includes(item.id));

  const pill = (item: ListItem) => (
    <Pill
      key={item.id}
      item={item}
      selected={selectedIds.includes(item.id)}
      disabled={disabledIds.includes(item.id)}
      onToggle={() => toggle(item)}
      palette={palette}
      imageStyle={imageStyle}
    />
  );

  return (
    <Stack gap={3}>
      {extra.length > 0 && <Wrap gap={2}>{extra.map(pill)}</Wrap>}
      {rows.map((row, index) => (
        <Stack key={row.label ?? index} gap={1.5}>
          {row.label && (
            <Text fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
              {row.label}
            </Text>
          )}
          <Wrap gap={2}>
            {row.loading
              ? [64, 88, 72, 96].map((width) => <Skeleton key={width} height="24px" width={`${width}px`} rounded="full" />)
              : row.items.map(pill)}
          </Wrap>
        </Stack>
      ))}
      {search && (
        <ItemSearch
          placeholder={search.placeholder}
          source={search.source}
          exclude={[...selectedIds, ...disabledIds]}
          onAdd={(item) => set([...selected, item])}
          imageStyle={imageStyle}
        />
      )}
      {matchToggle && selected.length > 1 && <MatchToggle any={any} onChange={(anyMode) => set(selected, anyMode)} />}
    </Stack>
  );
}
