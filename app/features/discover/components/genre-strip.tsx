import { Box, Flex, IconButton, Text } from "@chakra-ui/react";
import { useRef } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import type { GenreCard } from "../types";
import { GenreTile } from "./genre-grid";

/** Genres as one horizontally scrolling row, with buttons for people without a trackpad */
export default function GenreStrip({ genres }: { genres: GenreCard[] }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const scroll = (direction: 1 | -1) =>
    rowRef.current?.scrollBy({ left: direction * rowRef.current.clientWidth * 0.8, behavior: "smooth" });

  if (genres.length === 0) return null;

  return (
    <Box>
      <Flex align="center" justify="space-between" mb={2}>
        <Text fontSize="xs" color="fg.muted">Explore by genre</Text>
        <Flex gap={1}>
          <IconButton aria-label="Previous genres" size="2xs" variant="ghost" onClick={() => scroll(-1)}>
            <LuChevronLeft />
          </IconButton>
          <IconButton aria-label="More genres" size="2xs" variant="ghost" onClick={() => scroll(1)}>
            <LuChevronRight />
          </IconButton>
        </Flex>
      </Flex>
      <Box position="relative">
        <Flex
          ref={rowRef}
          gap={2}
          overflowX="auto"
          scrollSnapType="x mandatory"
          css={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
        >
          {genres.map((genre) => (
            <Box key={genre.id} flex="0 0 116px" scrollSnapAlign="start">
              <GenreTile genre={genre} />
            </Box>
          ))}
        </Flex>
        {/* Fade the cut-off edge so it reads as scrollable */}
        <Box
          position="absolute"
          top={0}
          bottom={0}
          right={0}
          width="32px"
          pointerEvents="none"
          bgGradient="to-l"
          gradientFrom="bg.muted"
          gradientTo="transparent"
        />
      </Box>
    </Box>
  );
}
