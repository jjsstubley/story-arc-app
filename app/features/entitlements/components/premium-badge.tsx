import { Badge } from "@chakra-ui/react";
import { LuCrown } from "react-icons/lu";

/** Marks a premium capability. A label only: access is decided by useEntitlement. */
export default function PremiumBadge() {
  return (
    <Badge colorPalette="purple" variant="subtle" size="xs" gap={1}>
      <LuCrown /> Premium
    </Badge>
  );
}
