import { Box, Heading, NativeSelect, Stack, Switch, Text, chakra } from "@chakra-ui/react";
import { useSaveStreamingSettings, useStreamingSettings } from "../queries";
import type { StreamingSettings, WatchProvider, WatchRegion } from "../types";
import ProviderPicker from "./provider-picker";

interface StreamingSettingsPanelProps {
  initialSettings: StreamingSettings;
  regions: WatchRegion[];
  /** Services for the saved region, when the loader got them */
  initialProviders?: WatchProvider[];
}

/** The settings page section for choosing a country and streaming services. Saves as you go. */
export default function StreamingSettingsPanel({ initialSettings, regions, initialProviders }: StreamingSettingsPanelProps) {
  const { data: settings = initialSettings } = useStreamingSettings({ initialData: initialSettings });
  const save = useSaveStreamingSettings();
  const selected = settings.provider_ids;

  const toggleProvider = (id: number) => {
    const next = selected.includes(id) ? selected.filter((p) => p !== id) : [...selected, id];
    save.mutate({ provider_ids: next });
  };

  return (
    <Stack gap={8}>
      <Box>
        <Heading as="h2" size="md" mb={1}>Streaming services</Heading>
        <Text fontSize="sm" color="fg.muted">
          Pick the services you subscribe to. Search can then show only films you can stream on them.
        </Text>
      </Box>

      <Box maxW="sm">
        <chakra.label htmlFor="watch-region" fontSize="sm" fontWeight="medium" display="block" mb={2}>
          Country
        </chakra.label>
        <NativeSelect.Root size="sm">
          <NativeSelect.Field
            id="watch-region"
            value={settings.watch_region}
            onChange={(e) => save.mutate({ watch_region: e.currentTarget.value })}
          >
            {regions.map((region) => (
              <option key={region.code} value={region.code}>{region.name}</option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <Text fontSize="xs" color="fg.muted" mt={2}>
          What&apos;s available to stream differs by country.
        </Text>
      </Box>

      <Box>
        <Text fontSize="sm" fontWeight="medium" mb={3}>
          Your services{selected.length > 0 && ` · ${selected.length} selected`}
        </Text>
        <ProviderPicker
          region={settings.watch_region}
          selected={selected}
          onToggle={toggleProvider}
          initialProviders={settings.watch_region === initialSettings.watch_region ? initialProviders : undefined}
        />
      </Box>

      <Switch.Root
        checked={settings.start_with_my_services}
        onCheckedChange={(e) => save.mutate({ start_with_my_services: e.checked })}
        alignItems="flex-start"
        colorPalette="orange"
      >
        <Switch.HiddenInput />
        <Switch.Control mt="2px">
          <Switch.Thumb />
        </Switch.Control>
        <Switch.Label>
          <Text fontSize="sm" fontWeight="medium">Start searches with only my services</Text>
          <Text fontSize="xs" color="fg.muted" fontWeight="normal">
            You can still turn it off for any search.
          </Text>
        </Switch.Label>
      </Switch.Root>
    </Stack>
  );
}
