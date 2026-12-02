import { Box, Button, Image, SimpleGrid, Skeleton, Text, chakra } from "@chakra-ui/react";
import { useState } from "react";
import { LuCheck } from "react-icons/lu";
import { InlineError } from "~/shared/ui/inline-error";
import { useWatchProviders } from "../queries";
import type { WatchProvider } from "../types";

const COLLAPSED_COUNT = 24;

interface ProviderPickerProps {
  region: string;
  selected: number[];
  onToggle: (providerId: number) => void;
  initialProviders?: WatchProvider[];
}

/** Grid of a region's streaming services; tap a logo to add or remove it */
export default function ProviderPicker({ region, selected, onToggle, initialProviders }: ProviderPickerProps) {
  const { data: providers, error, refetch, isPending } = useWatchProviders(region, { initialData: initialProviders });
  const [showAll, setShowAll] = useState(false);

  if (isPending) {
    return (
      <SimpleGrid minChildWidth="96px" gap={3}>
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} height="92px" rounded="lg" />
        ))}
      </SimpleGrid>
    );
  }

  if (error) {
    return <InlineError fallback="Couldn't load the streaming services." error={error} onRetry={() => refetch()} />;
  }

  // Keep chosen services visible even when they're past the fold
  const shown = showAll
    ? providers
    : providers.filter((provider, index) => index < COLLAPSED_COUNT || selected.includes(provider.provider_id));

  return (
    <Box>
      <SimpleGrid minChildWidth="96px" gap={3}>
        {shown.map((provider) => (
          <ProviderTile
            key={provider.provider_id}
            provider={provider}
            selected={selected.includes(provider.provider_id)}
            onClick={() => onToggle(provider.provider_id)}
          />
        ))}
      </SimpleGrid>
      {providers.length > shown.length && (
        <Button mt={4} size="sm" variant="ghost" onClick={() => setShowAll(true)}>
          Show all {providers.length} services
        </Button>
      )}
    </Box>
  );
}

function ProviderTile({ provider, selected, onClick }: { provider: WatchProvider; selected: boolean; onClick: () => void }) {
  return (
    <chakra.button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      position="relative"
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap={2}
      p={2}
      rounded="lg"
      borderWidth="2px"
      borderColor={selected ? "orange.400" : "transparent"}
      bg={selected ? "orange.subtle" : "bg.subtle"}
      _hover={{ borderColor: selected ? "orange.300" : "border.emphasized" }}
      _focusVisible={{ outline: "2px solid", outlineColor: "orange.400", outlineOffset: "2px" }}
      transition="border-color 0.15s, background 0.15s"
      cursor="pointer"
      minW={0}
    >
      {provider.logo_path ? (
        <Image
          src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
          loading="lazy"
          alt=""
          boxSize="44px"
          rounded="md"
          opacity={selected ? 1 : 0.8}
        />
      ) : (
        <Box boxSize="44px" rounded="md" bg="bg.muted" />
      )}
      <Text fontSize="xs" lineClamp={2} textAlign="center" width="100%">
        {provider.provider_name}
      </Text>
      {selected && (
        <Box position="absolute" top={1} right={1} rounded="full" bg="orange.400" color="black" p="2px">
          <LuCheck size={12} />
        </Box>
      )}
    </chakra.button>
  );
}
