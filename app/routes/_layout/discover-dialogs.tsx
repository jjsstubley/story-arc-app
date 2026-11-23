import { Button, Flex, Input } from "@chakra-ui/react";
import { useState } from "react";
import { DiscoverSheet, PremiumBadge, useDiscover } from "~/features/discover";
import FilterSearch from "~/components/search/filter-search";
import SuggestionsResults from "~/components/search/suggestions/results";
import type { FilterOptionsProps } from "~/components/sidepanel/nav-sections";
import { useSuggestionStream } from "~/hooks/use-suggestion-stream";

/** The Discover dialogs, opened from the Discover nav cards */
export default function DiscoverDialogs({ filters }: { filters: FilterOptionsProps }) {
  const { mode, close } = useDiscover();

  return (
    <>
      <DiscoverSheet open={mode === "filters"} onClose={close} title="Explore with filters">
        <FilterSearch
          genres={filters.genres}
          providers={filters.providers}
          people={filters.people}
          regions={filters.regions}
          languages={filters.languages}
          defaults={filters.defaults}
          sort_by={filters.sort_by}
          streaming={filters.streaming}
        />
      </DiscoverSheet>
      <DiscoverSheet open={mode === "ai"} onClose={close} title="AI discovery" badge={<PremiumBadge />}>
        <AiDiscovery />
      </DiscoverSheet>
    </>
  );
}

/** Describe a film, get streamed recommendations shaped by the user's taste profile */
function AiDiscovery() {
  const stream = useSuggestionStream();
  const [query, setQuery] = useState("");
  const isStreaming = stream.state.status === "streaming";
  const canSearch = query.trim().length > 0 && !isStreaming;

  const search = () => {
    if (canSearch) stream.start(query.trim());
  };

  return (
    <Flex direction="column" gap={6}>
      <Flex gap={2} direction={{ base: "column", sm: "row" }}>
        <Input
          name="query"
          colorPalette="orange"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="A slow-burn thriller set somewhere cold…"
        />
        <Button colorPalette="orange" onClick={search} disabled={!canSearch} loading={isStreaming}>
          Recommend
        </Button>
      </Flex>
      {stream.state.status !== "idle" && <SuggestionsResults stream={stream} />}
    </Flex>
  );
}
