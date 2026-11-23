import { Button, Stack, Text, Textarea, Wrap } from "@chakra-ui/react";
import { useNavigate } from "@remix-run/react";
import { useState } from "react";
import { PremiumNotice, useEntitlement } from "~/features/entitlements";
import { MAX_QUERY_LENGTH, aiDiscoveryPath } from "../ai";

const EXAMPLES = [
  "A slow-burn thriller set somewhere cold",
  "Feel-good films about unlikely friendships",
  "Mind-bending sci-fi that isn't too long",
];

/** Describe a film; the results open on the AI discovery page */
export default function AiPrompt({ initialQuery = "", signedIn }: { initialQuery?: string; signedIn: boolean }) {
  const navigate = useNavigate();
  const { allowed } = useEntitlement("ai-discovery");
  const [query, setQuery] = useState(initialQuery);
  const trimmed = query.trim();

  if (!allowed) return <PremiumNotice capabilityName="AI discovery" />;

  const submit = () => {
    if (trimmed) navigate(aiDiscoveryPath(trimmed));
  };

  return (
    <Stack gap={4}>
      <Textarea
        name="query"
        aria-label="Describe the kind of film you're looking for"
        colorPalette="orange"
        rows={3}
        resize="none"
        maxLength={MAX_QUERY_LENGTH}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          // Enter searches; Shift+Enter starts a new line
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Describe the kind of film you're in the mood for…"
      />
      {!trimmed && (
        <Wrap gap={2}>
          {EXAMPLES.map((example) => (
            <Button key={example} size="xs" variant="outline" rounded="full" color="fg.muted" onClick={() => setQuery(example)}>
              {example}
            </Button>
          ))}
        </Wrap>
      )}
      <Text fontSize="xs" color="fg.muted">
        {signedIn ? "Picks are shaped by your ratings and favourites, and skip films you've seen." : "Sign in to get picks shaped by your taste."}
      </Text>
      <Button colorPalette="orange" alignSelf={{ base: "stretch", sm: "flex-end" }} disabled={!trimmed} onClick={submit}>
        Find films
      </Button>
    </Stack>
  );
}
