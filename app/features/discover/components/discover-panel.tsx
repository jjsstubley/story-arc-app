import { Box, Stack, Text } from "@chakra-ui/react";
import type { GenreCard } from "../types";
import DiscoverEntryCards from "./discover-entry-cards";
import GenreGrid from "./genre-grid";
import GenreStrip from "./genre-strip";

/**
 * The side panel's Discover block: the two entry cards, then genres. With the
 * library below it they're a compact row; on their own (signed out) a grid
 * that fills the panel.
 */
export default function DiscoverPanel({ genres, layout = "strip" }: { genres: GenreCard[]; layout?: "strip" | "grid" }) {
  return (
    <Stack gap={4} height={layout === "grid" ? "100%" : undefined} minH={0}>
      <DiscoverEntryCards />
      {layout === "strip" ? (
        <GenreStrip genres={genres} />
      ) : (
        <Stack gap={2} flex="1" minH={0}>
          <Text fontSize="xs" color="fg.muted">Explore by genre</Text>
          <Box flex="1" minH={0} overflowY="auto" css={{ scrollbarWidth: "thin" }}>
            <GenreGrid genres={genres} />
          </Box>
        </Stack>
      )}
    </Stack>
  );
}
