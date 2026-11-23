import { Alert, Badge, Box, GridItem, Heading, Text } from "@chakra-ui/react";
import { MovieSuggestionInterface } from "~/interfaces/suggestions";
import MoviePoster from "../movie/previews/poster";
import { getFormattedDate } from "~/utils/helpers";
import { Link } from "@remix-run/react";
import { WiStars } from "react-icons/wi";
const MovieSearchItem = ({ item }: { item: MovieSuggestionInterface}) => {
  
  return (
    <GridItem p="4" rounded="md" borderColor="gray.100" display="flex" flexDirection={{ base: "column", sm: "row" }} gap={{ base: 4, md: 8 }} bg="gray.900" mb={{ base: 4, md: 8 }}>
        <Box width={{ base: "160px", sm: "200px", md: "250px" }} flexShrink={0}>{ item.tmdbData && (<MoviePoster item={item.tmdbData} /> )}</Box>
        <Box flex="1" minW={0}>
            <Heading as="h3" lineHeight={1} letterSpacing={{ base: "0.1rem", md: "0.225rem" }} fontSize={{ base: "2xl", md: "4xl" }} fontFamily="'Epilogue', sans-serif" fontWeight={400}>{item.title}</Heading>
            { item.because_you_liked && (
              <Text mt={3} fontSize="sm" color="orange.300">
                Because you liked <Text as="em">{item.because_you_liked}</Text>
              </Text>
            )}
            <Alert.Root title="Success" status="success" mt={4} colorPalette="green">
              <Alert.Indicator><WiStars /></Alert.Indicator>
              <Alert.Content color="fg">
                <Alert.Title>Ai Reason</Alert.Title>
                <Alert.Description>
                  {item.reason}
                </Alert.Description>
              </Alert.Content>
            </Alert.Root>
            <Text mt={4}>{item.tmdbData?.overview}</Text>
            { item.tmdbData && (<Text mt={4}>Released { getFormattedDate({release_date: item.tmdbData.release_date, options: {year: 'numeric', month: 'long',day: 'numeric'}, region:'en-US'}) }</Text>)}

            <Box display="flex" gap={2} mt={4}>
                {
                  item.tags.map((item, index) => (
                    <Link to={`/genres/${item.toLowerCase()}`} key={index}>
                      <Badge size="md" colorPalette="orange"> {item} </Badge>
                    </Link>
                  ))
                }
            </Box>
            <Box display="flex" gap={2} mt={4}>
                {
                  item.themes.map((item, index) => (
                    <Link to={`/genres/${item.toLowerCase()}`} key={index}>
                      <Badge size="md" colorPalette="red"> {item} </Badge>
                    </Link>
                  ))
                }
            </Box>

        </Box>
    </GridItem>
  );
};

export default MovieSearchItem;