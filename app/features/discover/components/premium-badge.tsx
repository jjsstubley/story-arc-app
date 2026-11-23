import { Badge } from "@chakra-ui/react";
import { LuCrown } from "react-icons/lu";

/** Marks a premium capability. There's no entitlement system yet, so this is a label only. */
export default function PremiumBadge() {
  return (
    <Badge colorPalette="purple" variant="subtle" size="xs" gap={1}>
      <LuCrown /> Premium
    </Badge>
  );
}
