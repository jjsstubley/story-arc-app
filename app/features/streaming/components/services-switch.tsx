import { HStack, Link as ChakraLink, Switch, Text } from "@chakra-ui/react";
import { Link } from "@remix-run/react";
import type { ServicesMode } from "../services";

interface ServicesSwitchProps {
  mode: ServicesMode;
  /** False when signed out or no services are saved: shows a link to set them up instead */
  hasServices: boolean;
  onChange: (mode: ServicesMode) => void;
}

/** "Only my services" switch for search results and filters */
export default function ServicesSwitch({ mode, hasServices, onChange }: ServicesSwitchProps) {
  if (!hasServices) {
    return (
      <Text fontSize="xs" color="fg.muted">
        <ChakraLink asChild color="orange.400">
          <Link to="/settings">Add your streaming services</Link>
        </ChakraLink>{" "}
        to see only films you can watch.
      </Text>
    );
  }

  return (
    <HStack gap={3} justify="space-between" wrap="wrap">
      <Switch.Root
        size="sm"
        colorPalette="orange"
        checked={mode === "mine"}
        onCheckedChange={(e) => onChange(e.checked ? "mine" : "all")}
      >
        <Switch.HiddenInput />
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        <Switch.Label fontSize="sm">Only my services</Switch.Label>
      </Switch.Root>
      <ChakraLink asChild fontSize="xs" color="fg.muted">
        <Link to="/settings">Edit services</Link>
      </ChakraLink>
    </HStack>
  );
}
