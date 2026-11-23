import { useLocation, useSearchParams } from "@remix-run/react";
import { AI_PATH, AiPrompt, DiscoverSheet, FilterDiscovery, SheetBody, readAiSearch, useDiscover } from "~/features/discover";
import { PremiumBadge } from "~/features/entitlements";
import type { FilterOptionsProps } from "~/components/sidepanel/nav-sections";

/** The Discover dialogs, opened from the Discover nav cards and from results pages */
export default function DiscoverDialogs({ filters, signedIn }: { filters: FilterOptionsProps; signedIn: boolean }) {
  const { mode, close } = useDiscover();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  // From the AI page, start from the current description so it can be reworded
  const currentQuery = location.pathname === AI_PATH ? readAiSearch(searchParams).query : "";

  return (
    <>
      <DiscoverSheet open={mode === "filters"} onClose={close} title="Explore with filters">
        <FilterDiscovery options={filters} initialFilters={filters.defaults} initialSort={filters.sort_by} signedIn={signedIn} />
      </DiscoverSheet>
      <DiscoverSheet open={mode === "ai"} onClose={close} title="AI discovery" badge={<PremiumBadge />}>
        <SheetBody>
          <AiPrompt initialQuery={currentQuery} signedIn={signedIn} />
        </SheetBody>
      </DiscoverSheet>
    </>
  );
}
