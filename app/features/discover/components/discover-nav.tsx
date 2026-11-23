import { Heading, Stack } from "@chakra-ui/react";
import type { GenreCard } from "../types";
import DiscoverEntryCards from "./discover-entry-cards";
import GenreGrid from "./genre-grid";

/** Contents of the Discover nav section */
export default function DiscoverNav({ genres }: { genres: GenreCard[] }) {
  return (
    <Stack gap={6}>
      <DiscoverEntryCards />
      {genres.length > 0 && (
        <Stack gap={3}>
          <Heading as="h3" size="sm" color="whiteAlpha.600">Explore by genre</Heading>
          <GenreGrid genres={genres} />
        </Stack>
      )}
    </Stack>
  );
}
