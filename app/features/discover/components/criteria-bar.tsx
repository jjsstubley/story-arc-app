import { Button, Flex } from "@chakra-ui/react";
import { useNavigate } from "@remix-run/react";
import { LuSlidersHorizontal } from "react-icons/lu";
import { useDiscover } from "../context";
import { refinedResultsPath } from "../links";
import type { DiscoverFilter } from "../types";
import CriteriaChips from "./criteria-chips";

/** A results page's criteria: remove one in place, or reopen the filter dialog to change more */
export default function CriteriaBar({ filters }: { filters: DiscoverFilter[] }) {
  const navigate = useNavigate();
  const { open } = useDiscover();
  // The grid updates sort/page with replaceState, so build from the live URL
  const change = (next: DiscoverFilter[]) => navigate(refinedResultsPath(window.location.search, next));

  return (
    <Flex gap={3} align="center" wrap="wrap">
      <CriteriaChips filters={filters} onChange={change} onClear={() => change([])} />
      <Button size="sm" variant="outline" rounded="full" onClick={() => open("filters")}>
        <LuSlidersHorizontal /> {filters.length > 0 ? "Edit filters" : "Add filters"}
      </Button>
    </Flex>
  );
}
