import { Stack, Text } from "@chakra-ui/react";
import PremiumBadge from "./premium-badge";

/** Shown in place of a premium capability the user can't use. There's nothing to buy yet, so no call to action. */
export default function PremiumNotice({ capabilityName }: { capabilityName: string }) {
  return (
    <Stack gap={3} align="flex-start" py={6}>
      <PremiumBadge />
      <Text fontWeight="semibold">{capabilityName} is a premium feature.</Text>
      <Text fontSize="sm" color="fg.muted">It isn&apos;t included in your plan.</Text>
    </Stack>
  );
}
