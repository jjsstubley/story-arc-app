import { Box, Button, Flex, Heading, Input, Stack, Tag, Text, Wrap } from "@chakra-ui/react";
import { useNavigate } from "@remix-run/react";
import { useEffect, useState } from "react";
import { LuPencil } from "react-icons/lu";
import SuggestionsResults from "~/components/search/suggestions/results";
import { PremiumBadge, PremiumNotice, useEntitlement } from "~/features/entitlements";
import { useSuggestionStream } from "~/hooks/use-suggestion-stream";
import { MAX_QUERY_LENGTH, MAX_REFINEMENTS, aiDiscoveryPath, composeAiQuery, type AiSearch } from "../ai";
import { useDiscover } from "../context";
import AiPrompt from "./ai-prompt";

/**
 * AI recommendations on the page: the description, refinements as chips,
 * a box to refine further, then the streamed results. Each refinement is a
 * new URL, so back goes to the previous step.
 */
export default function AiDiscoveryView({ search, signedIn }: { search: AiSearch; signedIn: boolean }) {
  const { allowed } = useEntitlement("ai-discovery");

  return (
    <Box px={{ base: 4, md: 8 }} py={{ base: 6, md: 8 }}>
      <Flex align="center" gap={2} mb={3}>
        <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.3em" color="orange.400">
          AI discovery
        </Text>
        <PremiumBadge />
      </Flex>
      {!allowed ? (
        <PremiumNotice capabilityName="AI discovery" />
      ) : search.query ? (
        <Results search={search} />
      ) : (
        <Box maxW="2xl">
          <Heading as="h1" fontSize={{ base: "2xl", md: "4xl" }} fontWeight="light" mb={6}>
            What are you in the mood for?
          </Heading>
          <AiPrompt signedIn={signedIn} />
        </Box>
      )}
    </Box>
  );
}

function Results({ search }: { search: AiSearch }) {
  const navigate = useNavigate();
  const { open } = useDiscover();
  const stream = useSuggestionStream();
  const { start } = stream;
  const composed = composeAiQuery(search);

  // A new search or refinement is a new URL; the page streams for it
  useEffect(() => {
    start(composed);
  }, [composed, start]);

  const refine = (refinements: string[]) => navigate(aiDiscoveryPath(search.query, refinements));

  return (
    <Stack gap={6}>
      <Stack gap={3}>
        <Flex align="flex-start" gap={3}>
          <Heading as="h1" fontSize={{ base: "2xl", md: "4xl" }} fontWeight="light" lineHeight="short" flex="1" minW={0}>
            &ldquo;{search.query}&rdquo;
          </Heading>
          <Button size="sm" variant="ghost" flexShrink={0} onClick={() => open("ai")} aria-label="New description">
            <LuPencil /> <Box as="span" hideBelow="sm">New search</Box>
          </Button>
        </Flex>
        {search.refinements.length > 0 && (
          <Wrap gap={2}>
            {search.refinements.map((refinement, index) => (
              <Tag.Root key={`${index}-${refinement}`} size="lg" variant="subtle" colorPalette="purple" rounded="full">
                <Tag.Label>{refinement}</Tag.Label>
                <Tag.EndElement>
                  <Tag.CloseTrigger
                    aria-label={`Remove refinement ${refinement}`}
                    onClick={() => refine(search.refinements.filter((_, i) => i !== index))}
                  />
                </Tag.EndElement>
              </Tag.Root>
            ))}
          </Wrap>
        )}
      </Stack>

      {search.refinements.length < MAX_REFINEMENTS && (
        <RefineInput onRefine={(text) => refine([...search.refinements, text])} />
      )}

      <SuggestionsResults stream={stream} />
    </Stack>
  );
}

function RefineInput({ onRefine }: { onRefine: (text: string) => void }) {
  const [text, setText] = useState("");
  const trimmed = text.trim();
  const submit = () => {
    if (trimmed) onRefine(trimmed);
  };

  return (
    <Flex gap={2} maxW="2xl">
      <Input
        name="refine"
        aria-label="Refine these recommendations"
        colorPalette="orange"
        maxLength={MAX_QUERY_LENGTH}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="Refine: more recent, less violent, set in Europe…"
      />
      <Button variant="outline" disabled={!trimmed} onClick={submit}>
        Refine
      </Button>
    </Flex>
  );
}
