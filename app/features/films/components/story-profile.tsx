import { Box, Button, Grid, Skeleton, Text } from "@chakra-ui/react";
import { useState } from "react";
import { Section } from "~/components/layout/section";
import { useMovieWatched } from "~/features/watched";
import type { StoryDescriptor, StoryDescriptors } from "../types";

interface StoryProfileProps {
  movieId: number;
  /** From the page loader; null when the film has no (confident) story profile yet */
  story: StoryDescriptors | null;
}

function Row({ descriptor }: { descriptor: StoryDescriptor }) {
  return (
    <>
      <Text fontSize="sm" color="fg.muted">
        {descriptor.label}
      </Text>
      <Text fontSize="sm">{descriptor.values.join(" · ")}</Text>
    </>
  );
}

/**
 * The kind of story a film is, in a few words. Journey and Ending give away
 * how it goes, so they show once the user has watched the film, or on request.
 */
export default function StoryProfile({ movieId, story }: StoryProfileProps) {
  // Signed out this fails, which counts as not watched
  const watched = useMovieWatched(movieId);
  const [revealed, setRevealed] = useState(false);

  if (!story) return null;

  const open = story.descriptors.filter((descriptor) => !descriptor.spoiler);
  const spoilers = story.descriptors.filter((descriptor) => descriptor.spoiler);
  const showSpoilers = revealed || watched.data?.watched === true;

  return (
    <Section title="The story">
      <Text color="fg.muted" mb={4} maxW="2xl">
        {story.logline}
      </Text>
      <Grid templateColumns="auto 1fr" columnGap={6} rowGap={2} maxW="2xl" alignItems="baseline">
        {open.map((descriptor) => (
          <Row key={descriptor.label} descriptor={descriptor} />
        ))}
        {spoilers.length > 0 &&
          (showSpoilers ? (
            spoilers.map((descriptor) => <Row key={descriptor.label} descriptor={descriptor} />)
          ) : watched.isPending ? (
            <Skeleton gridColumn="1 / -1" height="5" width="48" />
          ) : (
            <Box gridColumn="1 / -1">
              <Button size="xs" variant="ghost" px={0} color="fg.muted" onClick={() => setRevealed(true)}>
                Show journey and ending (spoilers)
              </Button>
            </Box>
          ))}
      </Grid>
    </Section>
  );
}
