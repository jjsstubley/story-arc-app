import { Box, Flex, SimpleGrid, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { IoSparklesOutline } from "react-icons/io5";
import { LuSlidersHorizontal } from "react-icons/lu";
import { useDiscover } from "../context";
import { PremiumBadge } from "~/features/entitlements";

/** The two ways into a search: filters, or describing a film to the AI */
export default function DiscoverEntryCards() {
  const { open } = useDiscover();

  return (
    <SimpleGrid columns={2} gap={3}>
      <EntryCard
        icon={<LuSlidersHorizontal size={18} />}
        title="Explore with filters"
        description="Genre, era, rating, where to watch"
        bg="green.900/30"
        hoverBg="green.900/70"
        onClick={() => open("filters")}
      />
      <EntryCard
        icon={<IoSparklesOutline size={18} />}
        title="AI discovery"
        description="Describe what you're in the mood for"
        badge={<PremiumBadge />}
        bg="purple.900/30"
        hoverBg="purple.900/70"
        onClick={() => open("ai")}
      />
    </SimpleGrid>
  );
}

interface EntryCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  badge?: ReactNode;
  bg: string;
  hoverBg: string;
  onClick: () => void;
}

function EntryCard({ icon, title, description, badge, bg, hoverBg, onClick }: EntryCardProps) {
  return (
    <Box
      as="button"
      onClick={onClick}
      textAlign="left"
      display="flex"
      flexDirection="column"
      gap={2}
      p={3}
      rounded="lg"
      bg={bg}
      border="1px solid"
      borderColor="whiteAlpha.100"
      transition="background 0.2s, border-color 0.2s"
      _hover={{ bg: hoverBg, borderColor: "whiteAlpha.300" }}
      _focusVisible={{ outline: "2px solid", outlineColor: "orange.400" }}
    >
      <Flex justify="space-between" align="center" gap={2} color="orange.400" minH="20px">
        {icon}
        {badge}
      </Flex>
      <Text fontWeight="semibold" fontSize="sm" lineHeight="short">{title}</Text>
      <Text fontSize="xs" color="fg.muted" lineHeight="short">{description}</Text>
    </Box>
  );
}
