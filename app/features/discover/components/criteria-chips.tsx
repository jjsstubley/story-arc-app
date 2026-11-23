import { Button, Tag, Wrap } from "@chakra-ui/react";
import { toCriteria } from "../criteria";
import type { DiscoverFilter } from "../types";

interface CriteriaChipsProps {
  filters: DiscoverFilter[];
  onChange: (filters: DiscoverFilter[]) => void;
  /** Shows "Clear all" when there's more than one chip */
  onClear?: () => void;
}

/** The criteria of a search as removable chips */
export default function CriteriaChips({ filters, onChange, onClear }: CriteriaChipsProps) {
  const criteria = toCriteria(filters);
  if (criteria.length === 0) return null;

  return (
    <Wrap gap={2} align="center">
      {criteria.map((criterion) => (
        <Tag.Root key={criterion.id} size="lg" variant="subtle" colorPalette="orange" rounded="full" title={criterion.kind}>
          <Tag.Label>{criterion.label}</Tag.Label>
          <Tag.EndElement>
            <Tag.CloseTrigger
              aria-label={`Remove ${criterion.kind.toLowerCase()} ${criterion.label}`}
              onClick={() => onChange(criterion.remove(filters))}
            />
          </Tag.EndElement>
        </Tag.Root>
      ))}
      {onClear && criteria.length > 1 && (
        <Button size="xs" variant="ghost" color="fg.muted" onClick={onClear}>
          Clear all
        </Button>
      )}
    </Wrap>
  );
}
