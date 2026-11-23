import { Box, SimpleGrid, Text } from "@chakra-ui/react";
import { Link } from "@remix-run/react";
import { genreResultsPath } from "../links";
import type { GenreCard } from "../types";

/** Genre cards that open the filter results for that genre */
export default function GenreGrid({ genres }: { genres: GenreCard[] }) {
  return (
    <SimpleGrid columns={2} gap={2}>
      {genres.map((genre) => (
        <Link key={genre.id} to={genreResultsPath(genre)}>
          <Box
            position="relative"
            overflow="hidden"
            rounded="md"
            aspectRatio={16 / 9}
            bg="bg.emphasized"
            border="1px solid transparent"
            _hover={{ borderColor: "whiteAlpha.500", "& img": { transform: "scale(1.06)", filter: "grayscale(0%)" } }}
          >
            {genre.backdropPath && (
              <Box
                asChild
                position="absolute"
                inset={0}
                width="100%"
                height="100%"
                objectFit="cover"
                filter="grayscale(40%)"
                transition="transform 0.3s ease, filter 0.3s ease"
              >
                <img src={`https://image.tmdb.org/t/p/w300${genre.backdropPath}`} alt="" loading="lazy" />
              </Box>
            )}
            <Box position="absolute" inset={0} bgGradient="to-t" gradientFrom="blackAlpha.800" gradientTo="transparent" />
            <Text
              position="absolute"
              left={2}
              right={2}
              bottom={1.5}
              fontSize="xs"
              fontWeight="semibold"
              letterSpacing="0.05em"
              truncate
            >
              {genre.name}
            </Text>
          </Box>
        </Link>
      ))}
    </SimpleGrid>
  );
}
