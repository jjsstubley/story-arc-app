import { Flex, SegmentGroup, Text } from "@chakra-ui/react";

/** "All of these" (",") or "Any of these" ("|"): the only combinations TMDB honours */
export default function MatchToggle({ any, onChange }: { any: boolean; onChange: (any: boolean) => void }) {
  return (
    <Flex align="center" gap={3} wrap="wrap">
      <Text fontSize="xs" color="fg.muted">Films matching</Text>
      <SegmentGroup.Root size="xs" value={any ? "any" : "all"} onValueChange={(e) => onChange(e.value === "any")}>
        <SegmentGroup.Indicator />
        <SegmentGroup.Items items={[{ value: "all", label: "All of these" }, { value: "any", label: "Any of these" }]} />
      </SegmentGroup.Root>
    </Flex>
  );
}
