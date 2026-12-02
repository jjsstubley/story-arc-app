import { Box, Flex, Heading, Text } from "@chakra-ui/react";
import SortMenu, { type SortOption } from "~/components/search/filters/sort-menu";
import { useScrolledPast } from "~/hooks/use-scrolled-past";
import { formatReadableNumber } from "~/utils/helpers";
import { tmdbImageUrl } from "~/shared/tmdb-image";

interface ResultsHeaderProps {
  /** Small label above the title, e.g. "Genre" */
  eyebrow?: string;
  title: string;
  totalResults?: number;
  /** TMDB backdrop path used as the header's background */
  backdropPath?: string | null;
  sort: string;
  onSortChange: (sort: string) => void;
  /** Extra sorts offered first, e.g. "Best for me" */
  sortOptions?: SortOption[];
}

/**
 * Hero for a results grid, plus a compact bar that slides in once the hero has
 * scrolled away. The hero never changes size (resizing it moves the scroll
 * position, which made the old shrinking header flip back and forth).
 * Must be the first child of the scroll container, which is expected to have
 * `p={4}` (the header bleeds over it).
 */
export default function ResultsHeader(props: ResultsHeaderProps) {
  const { sentinelRef, anchorRef, scrolledPast } = useScrolledPast();

  return (
    <>
      {/* Sticky offsets are measured inside the container's padding, so cancel it */}
      <Box ref={anchorRef} position="sticky" top={-4} mx={-4} height={0} zIndex="docked">
        <ResultsStickyBar {...props} visible={scrolledPast} />
      </Box>
      <ResultsHero {...props} />
      <Box ref={sentinelRef} height={0} mb={4} />
    </>
  );
}

function ResultsHero({ eyebrow, title, totalResults, backdropPath, sort, onSortChange, sortOptions }: ResultsHeaderProps) {
  return (
    <Box position="relative" overflow="hidden" bg="bg.muted" mx={-4} mt={-4}>
      {backdropPath && (
        <Box
          position="absolute"
          inset={0}
          bgImage={{ base: `url(${tmdbImageUrl(backdropPath, "w780")})`, md: `url(${tmdbImageUrl(backdropPath, "w1280")})` }}
          bgSize="cover"
          bgPos="center 30%"
          filter="grayscale(70%)"
          opacity={0.6}
        />
      )}
      {/* Fade the image into the panel so the text stays readable */}
      <Box position="absolute" inset={0} bgGradient="to-t" gradientFrom="bg.muted" gradientVia="bg.muted/70" gradientTo="bg.muted/10" />
      <Box position="absolute" left={0} top={0} bottom={0} width="4px" bg="orange.400" />

      <Flex
        position="relative"
        px={{ base: 5, md: 8 }}
        pt={{ base: 10, md: 16 }}
        pb={6}
        gap={4}
        align="flex-end"
        justify="space-between"
        wrap="wrap"
      >
        <Box minW={0} flex="1">
          {eyebrow && (
            <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.3em" color="orange.400" mb={2}>
              {eyebrow}
            </Text>
          )}
          <Heading
            as="h1"
            fontSize={{ base: "4xl", md: "6xl" }}
            lineHeight="1"
            fontWeight="light"
            letterSpacing="0.08em"
            textShadow="0 2px 12px rgba(0,0,0,0.6)"
            truncate
          >
            {title}
          </Heading>
          {totalResults !== undefined && (
            <Text fontSize="sm" color="fg.muted" mt={3}>
              {formatReadableNumber(totalResults)} films
            </Text>
          )}
        </Box>
        <Box width={{ base: "100%", sm: "200px" }} flexShrink={0}>
          <SortMenu value={sort} onChange={(val) => onSortChange(val[0])} extraOptions={sortOptions} />
        </Box>
      </Flex>
    </Box>
  );
}

function ResultsStickyBar({ eyebrow, title, totalResults, backdropPath, sort, onSortChange, sortOptions, visible }: ResultsHeaderProps & { visible: boolean }) {
  return (
    <Box
      position="absolute"
      top={0}
      left={0}
      right={0}
      overflow="hidden"
      bg="bg.muted"
      borderBottom="1px solid"
      borderColor="whiteAlpha.200"
      shadow="lg"
      transform={visible ? "translateY(0)" : "translateY(-110%)"}
      opacity={visible ? 1 : 0}
      transition="transform 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.35s"
      pointerEvents={visible ? "auto" : "none"}
      aria-hidden={!visible}
    >
      {backdropPath && (
        <Box
          position="absolute"
          inset={0}
          bgImage={`url(https://image.tmdb.org/t/p/w780${backdropPath})`}
          bgSize="cover"
          bgPos="center 30%"
          filter="grayscale(70%)"
          opacity={0.35}
        />
      )}
      <Box position="absolute" inset={0} bgGradient="to-r" gradientFrom="bg.muted/90" gradientVia="bg.muted/60" gradientTo="bg.muted/30" />
      <Box position="absolute" left={0} top={0} bottom={0} width="3px" bg="orange.400" />

      <Flex position="relative" align="center" gap={3} px={{ base: 4, md: 6 }} py={2}>
        <Box minW={0} flex={1}>
          {eyebrow && (
            <Text fontSize="2xs" textTransform="uppercase" letterSpacing="0.25em" color="orange.400">
              {eyebrow}
            </Text>
          )}
          <Text fontWeight="semibold" letterSpacing="0.04em" truncate>
            {title}
            {totalResults !== undefined && (
              <Text as="span" fontWeight="normal" fontSize="xs" color="fg.muted" ml={2}>
                {formatReadableNumber(totalResults)} films
              </Text>
            )}
          </Text>
        </Box>
        <Box width={{ base: "160px", sm: "200px" }} flexShrink={0}>
          <SortMenu value={sort} onChange={(val) => onSortChange(val[0])} extraOptions={sortOptions} />
        </Box>
      </Flex>
    </Box>
  );
}
