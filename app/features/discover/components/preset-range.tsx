import { Box, Button, Stack, Wrap } from "@chakra-ui/react";
import { useState, type ReactNode } from "react";
import type { DiscoverFilter } from "../types";

export interface RangePreset {
  label: string;
  filters: DiscoverFilter[];
}

interface PresetRangeProps {
  presets: RangePreset[];
  /** The current filters of this range's type */
  current: DiscoverFilter[];
  onChange: (filters: DiscoverFilter[]) => void;
  /** The slider for a custom range; mounted when "Custom" is open */
  custom: ReactNode;
}

function sameFilters(a: DiscoverFilter[], b: DiscoverFilter[]): boolean {
  const norm = (filters: DiscoverFilter[]) => filters.map((f) => `${f.key}=${String(f.value)}`).sort().join("&");
  return norm(a) === norm(b);
}

/** Quick picks for a range, with a slider for anything else */
export default function PresetRange({ presets, current, onChange, custom }: PresetRangeProps) {
  const matching = presets.find((preset) => sameFilters(preset.filters, current));
  // Opens on a range no preset matches; stays open while sliding, even across a preset's exact value
  const [showCustom, setShowCustom] = useState(current.length > 0 && !matching);
  const active = showCustom ? undefined : matching;

  return (
    <Stack gap={4}>
      <Wrap gap={2}>
        {presets.map((preset) => {
          const isActive = preset === active;
          return (
            <Button
              key={preset.label}
              size="xs"
              rounded="full"
              variant={isActive ? "solid" : "outline"}
              colorPalette={isActive ? "orange" : "gray"}
              aria-pressed={isActive}
              onClick={() => {
                setShowCustom(false);
                onChange(isActive ? [] : preset.filters);
              }}
            >
              {preset.label}
            </Button>
          );
        })}
        <Button
          size="xs"
          rounded="full"
          variant={showCustom ? "subtle" : "ghost"}
          aria-expanded={showCustom}
          onClick={() => {
            // Opening starts the slider from the current pick; closing drops the custom range
            if (showCustom) onChange([]);
            setShowCustom(!showCustom);
          }}
        >
          Custom…
        </Button>
      </Wrap>
      {showCustom && <Box px={2} pb={6}>{custom}</Box>}
    </Stack>
  );
}
