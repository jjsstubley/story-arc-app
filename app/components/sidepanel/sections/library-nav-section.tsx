import { Box, Button, Flex, Stack, Text, VStack, Wrap, Heading } from "@chakra-ui/react"
import { Link } from "@remix-run/react";

import { LuPopcorn, LuSparkles } from "react-icons/lu";

import DefaultWatchlist from "../../watchlist/default-watchlist";
import { useState } from "react";
import CollectionsList from "~/components/collections/displays/collections-list";
import SavedSeriesList from "~/components/tv-series/saved-series-list";
import { WatchlistInterface } from "~/interfaces/watchlist";
import { TASTE_PATH } from "~/features/taste";
import { POPCORN_WATCHLIST_ID, useWatchlist } from "~/features/watchlists";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "movie", label: "Movies" },
  { value: "tv", label: "TV" },
  { value: "collections", label: "Collections" },
];

/** Small link to the taste profile, for the library panel's header */
export function TasteLink() {
  return (
    <Button asChild size="xs" variant="ghost" colorPalette="orange" color="orange.400" px={2}>
      <Link to={TASTE_PATH}>
        <LuSparkles /> Your taste
      </Link>
    </Button>
  );
}

interface LibraryNavSectionProps {
  watchlists?: WatchlistInterface[];
  /** Fill the parent's height and scroll the list inside it (the side panel) */
  fill?: boolean;
  /** Show the taste card at the top (the mobile sheet, which has no header action) */
  showTasteLink?: boolean;
}

export default function LibraryNavSection({ watchlists = [], fill = false, showTasteLink = true }: LibraryNavSectionProps) {
    const [filter, setFilter] = useState('all');
    const { data: popcornWatchlist } = useWatchlist(POPCORN_WATCHLIST_ID, {
      initialData: watchlists.find((watchlist) => watchlist.id === POPCORN_WATCHLIST_ID),
    });

  return (
    <Flex direction="column" gap={3} height={fill ? "100%" : undefined} minH={0}>
        {showTasteLink && (
          <Link to={TASTE_PATH}>
            <Box
              display="flex"
              alignItems="center"
              gap={3}
              p={3}
              rounded="md"
              border="1px solid"
              borderColor="orange.800"
              bgGradient="to-r"
              gradientFrom="orange.900/40"
              gradientTo="transparent"
              _hover={{ borderColor: "orange.500" }}
              transition="border-color 0.2s"
            >
              <LuSparkles color="var(--chakra-colors-orange-400)" />
              <Box>
                <Text fontSize="sm" fontWeight="semibold">Your taste</Text>
                <Text fontSize="xs" color="fg.muted">Story preferences and lists made for you</Text>
              </Box>
            </Box>
          </Link>
        )}
        <Wrap gap={1.5} flexShrink={0}>
          {FILTERS.map((option) => (
            <Button
              key={option.value}
              size="xs"
              rounded="full"
              variant={filter === option.value ? "solid" : "outline"}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </Wrap>
        <Box
          flex={fill ? "1" : undefined}
          minH={0}
          overflowY={fill ? "auto" : undefined}
          // Room for focus rings and hover borders inside the scroll area
          mx={-1}
          px={1}
          css={fill ? { scrollbarWidth: "thin" } : undefined}
        >
        {filter === 'collections' ? (
            <VStack gap={2} align="stretch">
              <CollectionsList />
              <Link to="/watchlists/popcorn">
                <Box
                  p={3}
                  rounded="md"
                  border="1px solid"
                  borderColor="gray.700"
                  _hover={{ bg: "gray.800", borderColor: "orange.500" }}
                  transition="all 0.2s"
                >
                  <Stack gap={1}>
                    <Box display="flex" gap={2} alignItems="center">
                      <LuPopcorn color="whiteAlpha.600" size={16} />
                      <Heading as="h4" size="sm" fontWeight="semibold">
                        Popcorn watchlist
                      </Heading>
                    </Box>
                    <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                      A quick list of movies you&apos;re in the mood to watch — perfect for tonight&apos;s lineup.
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      {popcornWatchlist?.watchlist_items?.length || 0} movies
                    </Text>
                  </Stack>
                </Box>
              </Link>
            </VStack>
        ) : filter === 'tv' ? (
            <SavedSeriesList />
        ) : (
            <DefaultWatchlist filter={filter} />
        )}
        </Box>
    </Flex>
  );
}
