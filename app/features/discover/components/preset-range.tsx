import { Box, Button, Stack, Text, Wrap } from "@chakra-ui/react";
import { useState, type ReactNode } from "react";
import type { DiscoverFilter } from "../types";

export interface RangePreset {
  label: string;
  /** Shown muted after the label, e.g. an era's years */
  hint?: string;
  filters: DiscoverFilter[];
}

export interface PresetGroup {
  label?: string;
  presets: RangePreset[];
}

interface PresetRangeProps {
  /** One row of quick picks, or labelled rows */
  presets: RangePreset[] | PresetGroup[];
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

function isGroups(presets: RangePreset[] | PresetGroup[]): presets is PresetGroup[] {
  return presets.length > 0 && "presets" in presets[0];
}

/** Quick picks for a range, with a slider for anything else */
export default function PresetRange({ presets, current, onChange, custom }: PresetRangeProps) {
  const groups: PresetGroup[] = isGroups(presets) ? presets : [{ presets }];
  const all = groups.flatMap((group) => group.presets);
  // Eras can share a range with a decade or a recent window; the first match lights up
  const matching = all.find((preset) => sameFilters(preset.filters, current));
  // Opens on a range no preset matches; stays open while sliding, even across a preset's exact value
  const [showCustom, setShowCustom] = useState(current.length > 0 && !matching);
  const active = showCustom ? undefined : matching;

  const pill = (preset: RangePreset) => {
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
        {preset.hint && (
          <Text as="span" fontWeight="normal" opacity={0.65}>
            {preset.hint}
          </Text>
        )}
      </Button>
    );
  };

  const customButton = (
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
  );

  return (
    <Stack gap={3}>
      {groups.map((group, index) => (
        <Stack key={group.label ?? index} gap={1.5}>
          {group.label && (
            <Text fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
              {group.label}
            </Text>
          )}
          <Wrap gap={2}>
            {group.presets.map(pill)}
            {index === groups.length - 1 && customButton}
          </Wrap>
        </Stack>
      ))}
      {showCustom && <Box px={2} pb={6} pt={1}>{custom}</Box>}
    </Stack>
  );
}
