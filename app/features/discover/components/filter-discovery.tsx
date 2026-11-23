import { Box, Button, CloseButton, Flex, Heading, SegmentGroup, Stack, Text, Wrap } from "@chakra-ui/react";
import { useLocation, useNavigate, useSearchParams } from "@remix-run/react";
import { useMemo, useState, type ReactNode } from "react";
import { LuChevronDown, LuChevronUp, LuPlus } from "react-icons/lu";

import SortMenu from "~/components/search/filters/sort-menu";
import RatingAvgSlider from "~/components/search/sliders/rating-avg";
import RatingCountSlider from "~/components/search/sliders/rating-count";
import ReleaseYearSlider from "~/components/search/sliders/release-year";
import RuntimeSlider from "~/components/search/sliders/runtime";
import {
  SERVICES_PARAM,
  ServicesSwitch,
  hasServices,
  parseServicesMode,
  resolveServicesMode,
  useStreamingSettings,
  type ServicesMode,
} from "~/features/streaming";
import { formatReadableNumber } from "~/utils/helpers";

import { currentDecade, rangeFilters, withKeyFilter, withRange, type RangeType } from "../criteria";
import { DEFAULT_SORT, RESULTS_PATH, encodeFilters, resultsPath } from "../links";
import { useFilmCount, useTrendingPicks } from "../queries";
import { CURATED_KEYWORDS, POPULAR_STUDIOS, TOP_COUNTRY_CODES, TOP_LANGUAGE_CODES, pickInOrder } from "../suggestions";
import type { DiscoverFilter, FilterOptions, ListItem } from "../types";
import CriteriaChips from "./criteria-chips";
import { SheetBody, SheetFooter } from "./discover-sheet";
import GenreChips, { genreIds } from "./genre-chips";
import ListPicker from "./list-picker";
import PresetRange, { type RangePreset } from "./preset-range";

type SectionId =
  | "period" | "rating" | "watch"
  | "keywords" | "cast" | "crew" | "studios" | "country" | "language" | "runtime" | "votes" | "excludeGenres";

/** Each section owns some filter keys and/or range types; removing it clears them */
const SECTIONS: Record<SectionId, { label: string; keys?: string[]; types?: RangeType[] }> = {
  period: { label: "Release period", types: ["releaseYear"] },
  rating: { label: "Rating", types: ["ratingAvg"] },
  watch: { label: "Where to watch", keys: ["with_watch_providers"] },
  keywords: { label: "Keywords", keys: ["with_keywords", "without_keywords"] },
  cast: { label: "Cast", keys: ["with_cast"] },
  crew: { label: "Crew", keys: ["with_crew"] },
  studios: { label: "Studios", keys: ["with_companies", "without_companies"] },
  country: { label: "Country", keys: ["with_origin_country"] },
  language: { label: "Language", keys: ["with_original_language"] },
  runtime: { label: "Runtime", types: ["runtime"] },
  votes: { label: "Number of votes", types: ["ratingCount"] },
  excludeGenres: { label: "Leave out genres", keys: ["without_genres"] },
};
const PRIMARY: SectionId[] = ["period", "rating", "watch"];
const MORE: SectionId[] = ["keywords", "cast", "crew", "studios", "country", "language", "runtime", "votes", "excludeGenres"];

function sectionHasValue(id: SectionId, filters: DiscoverFilter[]): boolean {
  const { keys = [], types = [] } = SECTIONS[id];
  return filters.some((filter) => keys.includes(filter.key) || (types as string[]).includes(filter.type));
}

function withoutSection(id: SectionId, filters: DiscoverFilter[]): DiscoverFilter[] {
  const { keys = [], types = [] } = SECTIONS[id];
  return filters.filter((filter) => !keys.includes(filter.key) && !(types as string[]).includes(filter.type));
}

function decadePresets(): RangePreset[] {
  const latest = currentDecade();
  const decades = Array.from({ length: 7 }, (_, i) => latest - i * 10);
  const presets = decades.map((decade) => ({
    label: `${decade}s`,
    filters: [
      { type: "releaseYear", key: "primary_release_date.gte", value: `${decade}-01-01` },
      // The current decade runs to today
      ...(decade === latest ? [] : [{ type: "releaseYear", key: "primary_release_date.lte", value: `${decade + 9}-12-31` }]),
    ],
  }));
  const oldest = decades[decades.length - 1];
  return [...presets, { label: `Before ${oldest}`, filters: [{ type: "releaseYear", key: "primary_release_date.lte", value: `${oldest - 1}-12-31` }] }];
}

const RATING_PRESETS: RangePreset[] = [6, 7, 8].map((min) => ({
  label: `${min}+`,
  filters: [{ type: "ratingAvg", key: "vote_average.gte", value: min }],
}));

const RUNTIME_PRESETS: RangePreset[] = [
  { label: "Under 90 min", filters: [{ type: "runtime", key: "with_runtime.lte", value: 90 }] },
  { label: "90 min – 2 hours", filters: [{ type: "runtime", key: "with_runtime.gte", value: 90 }, { type: "runtime", key: "with_runtime.lte", value: 120 }] },
  { label: "Over 2 hours", filters: [{ type: "runtime", key: "with_runtime.gte", value: 120 }] },
];

const VOTE_PRESETS: RangePreset[] = [
  { label: "100+ votes", filters: [{ type: "ratingCount", key: "vote_count.gte", value: 100 }] },
  { label: "1,000+ votes", filters: [{ type: "ratingCount", key: "vote_count.gte", value: 1000 }] },
  { label: "10,000+ votes", filters: [{ type: "ratingCount", key: "vote_count.gte", value: 10000 }] },
];

interface FilterDiscoveryProps {
  options: FilterOptions;
  /** The current search's criteria, to refine rather than start over */
  initialFilters?: DiscoverFilter[];
  initialSort?: string | null;
}

/**
 * The "Explore with filters" sheet contents: genres first, then any other
 * criterion added as a section with suggested pills. Nothing is required.
 */
export default function FilterDiscovery({ options, initialFilters, initialSort }: FilterDiscoveryProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState<DiscoverFilter[]>(initialFilters ?? []);
  const [sort, setSort] = useState(() => {
    // The results grid changes its sort without a navigation, so read the live URL there
    const liveSort = location.pathname === RESULTS_PATH && typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("sort")
      : null;
    return liveSort || initialSort || DEFAULT_SORT;
  });
  // Range sliders only read their values when they mount, so remount them after outside edits
  const [revision, setRevision] = useState(0);
  const replaceAll = (next: DiscoverFilter[]) => {
    setFilters(next);
    setRevision((r) => r + 1);
  };

  // Streaming: the shared cache picks up changes made on the settings page
  const { data: streamingSettings } = useStreamingSettings({ initialData: options.streaming ?? undefined, enabled: Boolean(options.streaming) });
  const canUseServices = hasServices(streamingSettings);
  const [servicesChoice, setServicesChoice] = useState<ServicesMode | null>(null);
  const servicesMode =
    servicesChoice ?? parseServicesMode(searchParams.get(SERVICES_PARAM)) ?? resolveServicesMode(null, streamingSettings ?? null);
  const usingServices = canUseServices && servicesMode === "mine";
  const services = canUseServices ? servicesMode : null;

  const byKey = (key: string) => filters.find((filter) => filter.key === key);
  const setKey = (next: DiscoverFilter) => setFilters((prev) => withKeyFilter(prev, next));
  const setRangeOf = (type: RangeType) => (values: DiscoverFilter[]) => setFilters((prev) => withRange(prev, type, values));

  // Sections
  const [openSections, setOpenSections] = useState<Set<SectionId>>(() => {
    const initial = new Set<SectionId>([...PRIMARY, ...MORE].filter((id) => sectionHasValue(id, filters)));
    if (usingServices) initial.add("watch");
    return initial;
  });
  const [moreOpen, setMoreOpen] = useState(false);
  const openSection = (id: SectionId) => setOpenSections((prev) => new Set(prev).add(id));
  const removeSection = (id: SectionId) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setFilters((prev) => withoutSection(id, prev));
    if (id === "watch" && canUseServices) setServicesChoice("all");
  };

  // Keywords and studios can be included or left out
  const [keywordMode, setKeywordMode] = useState<"with" | "without">(
    () => (byKey("without_keywords") && !byKey("with_keywords") ? "without" : "with")
  );
  const [studioMode, setStudioMode] = useState<"with" | "without">(
    () => (byKey("without_companies") && !byKey("with_companies") ? "without" : "with")
  );

  // Suggestions
  const trending = useTrendingPicks({ enabled: openSections.has("crew") || openSections.has("keywords") });
  const actors = useMemo<ListItem[]>(
    () => options.people
      .filter((person) => person.known_for_department === "Acting")
      .slice(0, 12)
      .map((person) => ({ id: String(person.id), name: person.name, image: person.profile_path })),
    [options.people]
  );
  const countries = useMemo<ListItem[]>(
    () => options.regions.map((region) => ({ id: region.iso_3166_1, name: region.english_name })).sort((a, b) => a.name.localeCompare(b.name)),
    [options.regions]
  );
  const languages = useMemo<ListItem[]>(
    () => options.languages.map((language) => ({ id: language.iso_639_1, name: language.english_name })).sort((a, b) => a.name.localeCompare(b.name)),
    [options.languages]
  );
  const providers = useMemo<ListItem[]>(
    () => [...options.providers]
      .sort((a, b) => a.display_priority - b.display_priority)
      .map((provider) => ({ id: String(provider.provider_id), name: provider.provider_name, image: provider.logo_path })),
    [options.providers]
  );
  const trendingKeywords = (trending.data?.keywords ?? []).filter((keyword) => !CURATED_KEYWORDS.some((k) => k.id === keyword.id));
  const crewRow = (label: string, items: ListItem[] | undefined) => ({ label, items: items ?? [], loading: trending.isPending });

  // Footer
  const count = useFilmCount(encodeFilters(filters), services);
  const total = count.data?.total;
  // TMDB stops counting at about 20,000
  const showLabel =
    total === undefined || count.isError
      ? "Show films"
      : total === 0
        ? "No films match"
        : `Show ${total >= 20000 ? "20K+" : formatReadableNumber(total)} films`;

  const renderSection = (id: SectionId): ReactNode => {
    switch (id) {
      case "period":
        return (
          <PresetRange
            key={`period-${revision}`}
            presets={decadePresets()}
            current={rangeFilters(filters, "releaseYear")}
            onChange={setRangeOf("releaseYear")}
            custom={<ReleaseYearSlider onValueChange={setRangeOf("releaseYear")} defaults={rangeFilters(filters, "releaseYear")} />}
          />
        );
      case "rating":
        return (
          <PresetRange
            key={`rating-${revision}`}
            presets={RATING_PRESETS}
            current={rangeFilters(filters, "ratingAvg")}
            onChange={setRangeOf("ratingAvg")}
            custom={<RatingAvgSlider onValueChange={setRangeOf("ratingAvg")} defaults={rangeFilters(filters, "ratingAvg")} />}
          />
        );
      case "watch":
        return (
          <Stack gap={4}>
            <ServicesSwitch mode={servicesMode} hasServices={canUseServices} onChange={setServicesChoice} />
            {/* Your services replace any picked here, so hide the picker while they apply */}
            {!usingServices && (
              <ListPicker
                filterKey="with_watch_providers"
                type="providers"
                filter={byKey("with_watch_providers")}
                onChange={setKey}
                rows={[{ items: providers.slice(0, 12) }]}
                search={{ placeholder: "Find a service", source: { items: providers } }}
                palette="green"
                imageStyle="logo"
              />
            )}
          </Stack>
        );
      case "keywords": {
        const key = `${keywordMode}_keywords`;
        return (
          <Stack gap={3}>
            <IncludeSwitch mode={keywordMode} onChange={setKeywordMode} />
            <ListPicker
              filterKey={key}
              type="keyword"
              filter={byKey(key)}
              onChange={setKey}
              rows={[
                { label: "Popular", items: CURATED_KEYWORDS },
                ...(trending.isPending || trendingKeywords.length > 0
                  ? [{ label: "Trending this week", items: trendingKeywords, loading: trending.isPending }]
                  : []),
              ]}
              search={{ placeholder: "Find a keyword", source: { kind: "keyword" } }}
              matchToggle={keywordMode === "with"}
              disabledIds={listIds(byKey(keywordMode === "with" ? "without_keywords" : "with_keywords"))}
              palette={keywordMode === "with" ? "orange" : "red"}
            />
          </Stack>
        );
      }
      case "cast":
        return (
          <ListPicker
            filterKey="with_cast"
            type="cast"
            filter={byKey("with_cast")}
            onChange={setKey}
            rows={[{ label: "Trending", items: actors }]}
            search={{ placeholder: "Find an actor", source: { kind: "person" } }}
            matchToggle
            defaultAny={false}
            palette="blue"
            imageStyle="person"
          />
        );
      case "crew":
        return (
          <ListPicker
            filterKey="with_crew"
            type="crew"
            filter={byKey("with_crew")}
            onChange={setKey}
            rows={[
              crewRow("Directors", trending.data?.directors),
              crewRow("Writers", trending.data?.writers),
              crewRow("Composers", trending.data?.composers),
            ]}
            search={{ placeholder: "Find a director, writer or composer", source: { kind: "person" } }}
            matchToggle
            defaultAny={false}
            palette="blue"
            imageStyle="person"
          />
        );
      case "studios": {
        const key = `${studioMode}_companies`;
        return (
          <Stack gap={3}>
            <IncludeSwitch mode={studioMode} onChange={setStudioMode} />
            <ListPicker
              filterKey={key}
              type="company"
              filter={byKey(key)}
              onChange={setKey}
              rows={[{ items: POPULAR_STUDIOS }]}
              search={{ placeholder: "Find a studio", source: { kind: "company" } }}
              matchToggle={studioMode === "with"}
              disabledIds={listIds(byKey(studioMode === "with" ? "without_companies" : "with_companies"))}
              palette={studioMode === "with" ? "orange" : "red"}
            />
          </Stack>
        );
      }
      case "country":
        return (
          <ListPicker
            filterKey="with_origin_country"
            type="countries"
            filter={byKey("with_origin_country")}
            onChange={setKey}
            rows={[{ items: pickInOrder(TOP_COUNTRY_CODES, countries) }]}
            search={{ placeholder: "Find a country", source: { items: countries } }}
          />
        );
      case "language":
        return (
          <ListPicker
            filterKey="with_original_language"
            type="languages"
            filter={byKey("with_original_language")}
            onChange={setKey}
            rows={[{ items: pickInOrder(TOP_LANGUAGE_CODES, languages) }]}
            search={{ placeholder: "Find a language", source: { items: languages } }}
          />
        );
      case "runtime":
        return (
          <PresetRange
            key={`runtime-${revision}`}
            presets={RUNTIME_PRESETS}
            current={rangeFilters(filters, "runtime")}
            onChange={setRangeOf("runtime")}
            custom={<RuntimeSlider onValueChange={setRangeOf("runtime")} defaults={rangeFilters(filters, "runtime")} />}
          />
        );
      case "votes":
        return (
          <PresetRange
            key={`votes-${revision}`}
            presets={VOTE_PRESETS}
            current={rangeFilters(filters, "ratingCount")}
            onChange={setRangeOf("ratingCount")}
            custom={<RatingCountSlider onValueChange={setRangeOf("ratingCount")} defaults={rangeFilters(filters, "ratingCount")} />}
          />
        );
      case "excludeGenres":
        return (
          <GenreChips
            genres={options.genres}
            filterKey="without_genres"
            filter={byKey("without_genres")}
            onChange={setKey}
            disabledIds={genreIds(byKey("with_genres"))}
          />
        );
    }
  };

  const closedPrimary = PRIMARY.filter((id) => !openSections.has(id));
  const closedMore = MORE.filter((id) => !openSections.has(id));

  return (
    <>
      <SheetBody>
        <Stack gap={8}>
          <CriteriaChips filters={filters} onChange={replaceAll} onClear={() => replaceAll([])} />

          <Stack gap={4}>
            <Heading as="h3" size="md" fontWeight="medium">What are you in the mood for?</Heading>
            <GenreChips
              genres={options.genres}
              filterKey="with_genres"
              filter={byKey("with_genres")}
              onChange={setKey}
              disabledIds={genreIds(byKey("without_genres"))}
            />
          </Stack>

          {[...PRIMARY, ...MORE].filter((id) => openSections.has(id)).map((id) => (
            <Section key={id} title={SECTIONS[id].label} onRemove={() => removeSection(id)}>
              {renderSection(id)}
            </Section>
          ))}

          <Stack gap={3}>
            <Wrap gap={2}>
              {closedPrimary.map((id) => (
                <AddButton key={id} label={SECTIONS[id].label} onClick={() => openSection(id)} />
              ))}
              {closedMore.length > 0 && (
                <Button size="sm" variant="ghost" color="fg.muted" rounded="full" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
                  More filters {moreOpen ? <LuChevronUp /> : <LuChevronDown />}
                </Button>
              )}
            </Wrap>
            {moreOpen && closedMore.length > 0 && (
              <Wrap gap={2}>
                {closedMore.map((id) => (
                  <AddButton key={id} label={SECTIONS[id].label} onClick={() => openSection(id)} />
                ))}
              </Wrap>
            )}
          </Stack>
        </Stack>
      </SheetBody>
      <SheetFooter>
        <Flex gap={3} align="center">
          <Box width={{ base: "150px", sm: "200px" }} flexShrink={0}>
            <SortMenu value={sort} onChange={(value) => setSort(value[0])} />
          </Box>
          <Button
            flex="1"
            colorPalette="orange"
            disabled={total === 0}
            onClick={() => navigate(resultsPath(filters, sort, services))}
          >
            {showLabel}
          </Button>
        </Flex>
      </SheetFooter>
    </>
  );
}

function listIds(filter?: DiscoverFilter): string[] {
  return filter ? String(filter.value).split(/[,|]/).filter(Boolean) : [];
}

function IncludeSwitch({ mode, onChange }: { mode: "with" | "without"; onChange: (mode: "with" | "without") => void }) {
  return (
    <SegmentGroup.Root size="xs" alignSelf="flex-start" value={mode} onValueChange={(e) => onChange(e.value as "with" | "without")}>
      <SegmentGroup.Indicator />
      <SegmentGroup.Items items={[{ value: "with", label: "Include" }, { value: "without", label: "Leave out" }]} />
    </SegmentGroup.Root>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button size="sm" variant="outline" borderStyle="dashed" rounded="full" onClick={onClick}>
      <LuPlus /> {label}
    </Button>
  );
}

function Section({ title, onRemove, children }: { title: string; onRemove: () => void; children: ReactNode }) {
  return (
    <Stack gap={3}>
      <Flex justify="space-between" align="center">
        <Text fontWeight="semibold" fontSize="sm">{title}</Text>
        <CloseButton size="2xs" variant="ghost" aria-label={`Remove ${title.toLowerCase()}`} onClick={onRemove} />
      </Flex>
      {children}
    </Stack>
  );
}
