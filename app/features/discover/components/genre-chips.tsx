import { Button, Flex, SegmentGroup, Stack, Text, Wrap } from "@chakra-ui/react";
import type { DiscoverFilter } from "../types";

interface GenreChipsProps {
  genres: { id: number; name: string }[];
  filterKey: "with_genres" | "without_genres";
  filter?: DiscoverFilter;
  onChange: (filter: DiscoverFilter) => void;
  /** Genres that can't be picked here, e.g. ones already included when excluding */
  disabledIds?: number[];
}

export function genreIds(filter?: DiscoverFilter): number[] {
  if (!filter) return [];
  return String(filter.value)
    .split(/[,|]/)
    .map((id) => parseInt(id, 10))
    .filter((id) => !Number.isNaN(id));
}

/** Toggleable genre chips. Included genres can match all (",") or any ("|") of the picks. */
export default function GenreChips({ genres, filterKey, filter, onChange, disabledIds = [] }: GenreChipsProps) {
  const selected = genreIds(filter);
  const matchAny = filterKey === "with_genres" && String(filter?.value ?? "").includes("|");

  const update = (ids: number[], any: boolean) => {
    const names = ids.map((id) => genres.find((g) => g.id === id)?.name ?? String(id));
    onChange({ type: "genre", key: filterKey, name: names, value: ids.join(any ? "|" : ",") });
  };

  const toggle = (id: number) =>
    update(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id], matchAny);

  return (
    <Stack gap={3}>
      <Wrap gap={2}>
        {genres.map((genre) => {
          const isSelected = selected.includes(genre.id);
          return (
            <Button
              key={genre.id}
              size="sm"
              rounded="full"
              variant={isSelected ? "solid" : "outline"}
              colorPalette={isSelected ? (filterKey === "with_genres" ? "orange" : "red") : "gray"}
              aria-pressed={isSelected}
              disabled={!isSelected && disabledIds.includes(genre.id)}
              onClick={() => toggle(genre.id)}
            >
              {genre.name}
            </Button>
          );
        })}
      </Wrap>
      {filterKey === "with_genres" && selected.length > 1 && (
        <Flex align="center" gap={3}>
          <Text fontSize="xs" color="fg.muted">Films matching</Text>
          <SegmentGroup.Root
            size="xs"
            value={matchAny ? "any" : "all"}
            onValueChange={(e) => update(selected, e.value === "any")}
          >
            <SegmentGroup.Indicator />
            <SegmentGroup.Items items={[{ value: "all", label: "All of these" }, { value: "any", label: "Any of these" }]} />
          </SegmentGroup.Root>
        </Flex>
      )}
    </Stack>
  );
}
