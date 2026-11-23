import { Box, Flex, Text } from "@chakra-ui/react";
import { Session } from "@supabase/supabase-js";
import type { ReactNode } from "react";
import { UserAccountDropdown } from "~/components/ui/user-account-dropdown";
import SidebarSignupCard from "~/components/auth/sidebar-signup-card";
import { getNavSections, type FilterOptionsProps } from "./nav-sections";

/** Desktop side panel: each nav section as an always-open card, stacked, with the account at the bottom */
const ArcSidePanel = ({ filters, session }: { filters: FilterOptionsProps; session: Session | null }) => {
  const sections = getNavSections(filters, session);

  return (
    <Box
      as="nav"
      aria-label="Main"
      w="25%"
      minWidth="300px"
      height="calc(100vh - 100px)"
      overflow="hidden"
      display={{ base: "none", md: "flex" }}
      flexDirection="column"
      gap={2}
    >
      {sections.map((section) => (
        <PanelCard
          key={section.value}
          label={section.label}
          icon={section.icon}
          action={section.panel.action}
          fill={section.panel.fill}
        >
          {section.panel.content}
        </PanelCard>
      ))}

      {session ? (
        <Box flexShrink={0} bg="bg.muted" rounded="lg">
          <UserAccountDropdown user={session.user} onSignOut={() => {}} className="user-account-dropdown" />
        </Box>
      ) : (
        <SidebarSignupCard />
      )}
    </Box>
  );
};

interface PanelCardProps {
  label: string;
  icon: ReactNode;
  action?: ReactNode;
  fill?: boolean;
  children: ReactNode;
}

function PanelCard({ label, icon, action, fill, children }: PanelCardProps) {
  return (
    <Box
      as="section"
      aria-label={label}
      bg="bg.muted"
      rounded="lg"
      p={4}
      display="flex"
      flexDirection="column"
      gap={3}
      flex={fill ? "1" : undefined}
      flexShrink={fill ? 1 : 0}
      minH={0}
    >
      <Flex align="center" justify="space-between" gap={2} minH="24px" flexShrink={0}>
        <Flex align="center" gap={2}>
          {icon}
          <Text as="h2" fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.2em" color="fg.muted">
            {label}
          </Text>
        </Flex>
        {action}
      </Flex>
      <Box flex={fill ? "1" : undefined} minH={0}>
        {children}
      </Box>
    </Box>
  );
}

export default ArcSidePanel;
