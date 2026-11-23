import { createListCollection, Portal, Select } from "@chakra-ui/react";
import { useMemo } from "react";
import { usePortalled } from "~/shared/ui/portal-context";

export interface SortOption {
  label: string;
  value: string;
}

const SORT_OPTIONS: SortOption[] = [
  { label: "Most popular", value: "popularity.desc" },
  { label: "Highest rated", value: "vote_average.desc" },
  { label: "Most rated", value: "vote_count.desc" },
  { label: "Most recent", value: "primary_release_date.desc" },
];

interface SortMenuProps {
  value: string;
  label?: string;
  onChange: (value: string[]) => void;
  /** Shown before the standard sorts, e.g. "Best for me" for signed-in users */
  extraOptions?: SortOption[];
}

const SortMenu = ({ value, label, onChange, extraOptions = [] }: SortMenuProps) => {
  const portalled = usePortalled();
  const collection = useMemo(() => createListCollection({ items: [...extraOptions, ...SORT_OPTIONS] }), [extraOptions]);

  return (
    <Select.Root variant="outline" collection={collection} defaultValue={[value]} onValueChange={(e) => onChange(e.value)}>
      <Select.HiddenSelect />
      { label && (<Select.Label mb={2}>{label}</Select.Label>)}
      <Select.Control>
        <Select.Trigger>
          <Select.ValueText placeholder="Most popular" />
        </Select.Trigger>
        <Select.IndicatorGroup>
          <Select.Indicator />
        </Select.IndicatorGroup>
      </Select.Control>
      <Portal disabled={!portalled}>
        <Select.Positioner>
          <Select.Content>
            {collection.items.map((option) => (
              <Select.Item item={option} key={option.value}>
                {option.label}
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Portal>
    </Select.Root>
  );
};

export default SortMenu;
