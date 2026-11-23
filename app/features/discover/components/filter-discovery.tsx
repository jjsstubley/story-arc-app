import { Badge, Box, Button, CloseButton, Flex, Heading, Stack, Text, Wrap } from "@chakra-ui/react";
import { useLocation, useNavigate, useSearchParams } from "@remix-run/react";
import { useState, type ReactNode } from "react";
import { LuChevronDown, LuChevronUp, LuPlus } from "react-icons/lu";

import CastCommandEngine from "~/components/search/CommandEngines/cast";
import CompanyCommandEngine from "~/components/search/CommandEngines/company";
import CountryCommandEngine from "~/components/search/CommandEngines/country";
import KeywordCommandEngine from "~/components/search/CommandEngines/keyword";
import LanguageCommandEngine from "~/components/search/CommandEngines/language";
import ProviderCommandEngine from "~/components/search/CommandEngines/provider";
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

import { currentDecade, rangeFilters, toCriteria, withKeyFilter, withRange, type RangeType } from "../criteria";
import { DEFAULT_SORT, RESULTS_PATH, encodeFilters, resultsPath } from "../links";
import { useFilmCount } from "../queries";
import type { DiscoverFilter, FilterOptions } from "../types";
import CriteriaChips from "./criteria-chips";
import { SheetBody, SheetFooter } from "./discover-sheet";
import GenreChips, { genreIds } from "./genre-chips";
import PresetRange, { type RangePreset } from "./preset-range";

type OptionalSection = "period" | "rating" | "watch";

const SECTION_LABELS: Record<OptionalSection, string> = {
  period: "Release period",
  rating: "Rating",
  watch: "Where to watch",
};

/** Criteria kept under "More filters" (chip ids are `key:name` or the range type) */
const MORE_KEYS = [
  "with_keywords", "without_keywords", "with_cast", "with_companies", "without_companies",
  "with_origin_country", "with_original_language", "without_genres", "runtime", "ratingCount",
];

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

interface FilterDiscoveryProps {
  options: FilterOptions;
  /** The current search's criteria, to refine rather than start over */
  initialFilters?: DiscoverFilter[];
  initialSort?: string | null;
}

/**
 * The "Explore with filters" sheet contents: genres first, a few common
 * criteria to add, the rest under "More filters". Nothing is required.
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
  // The text inputs and sliders only read their values when they mount, so remount them after outside edits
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

  const [openSections, setOpenSections] = useState<Set<OptionalSection>>(() => {
    const initial = new Set<OptionalSection>();
    if (rangeFilters(filters, "releaseYear").length) initial.add("period");
    if (rangeFilters(filters, "ratingAvg").length) initial.add("rating");
    if (byKey("with_watch_providers") || usingServices) initial.add("watch");
    return initial;
  });
  const openSection = (section: OptionalSection) => setOpenSections((prev) => new Set(prev).add(section));
  const removeSection = (section: OptionalSection) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.delete(section);
      return next;
    });
    if (section === "period") setFilters((prev) => withRange(prev, "releaseYear", []));
    if (section === "rating") setFilters((prev) => withRange(prev, "ratingAvg", []));
    if (section === "watch") {
      setFilters((prev) => prev.filter((filter) => filter.key !== "with_watch_providers"));
      if (canUseServices) setServicesChoice("all");
    }
  };
  const closedSections = (Object.keys(SECTION_LABELS) as OptionalSection[]).filter((s) => !openSections.has(s));

  const moreCount = toCriteria(filters).filter((c) => MORE_KEYS.includes(c.id.split(":")[0])).length;
  const [moreOpen, setMoreOpen] = useState(moreCount > 0);

  const encoded = encodeFilters(filters);
  const count = useFilmCount(encoded, services);
  const total = count.data?.total;
  // TMDB stops counting at about 20,000
  const showLabel =
    total === undefined || count.isError
      ? "Show films"
      : total === 0
        ? "No films match"
        : `Show ${total >= 20000 ? "20K+" : formatReadableNumber(total)} films`;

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

          {openSections.has("period") && (
            <Section title={SECTION_LABELS.period} onRemove={() => removeSection("period")}>
              <PresetRange
                key={`period-${revision}`}
                presets={decadePresets()}
                current={rangeFilters(filters, "releaseYear")}
                onChange={setRangeOf("releaseYear")}
                custom={<ReleaseYearSlider onValueChange={setRangeOf("releaseYear")} defaults={rangeFilters(filters, "releaseYear")} />}
              />
            </Section>
          )}
          {openSections.has("rating") && (
            <Section title={SECTION_LABELS.rating} onRemove={() => removeSection("rating")}>
              <PresetRange
                key={`rating-${revision}`}
                presets={RATING_PRESETS}
                current={rangeFilters(filters, "ratingAvg")}
                onChange={setRangeOf("ratingAvg")}
                custom={<RatingAvgSlider onValueChange={setRangeOf("ratingAvg")} defaults={rangeFilters(filters, "ratingAvg")} />}
              />
            </Section>
          )}
          {openSections.has("watch") && (
            <Section title={SECTION_LABELS.watch} onRemove={() => removeSection("watch")}>
              <Stack gap={4}>
                <ServicesSwitch mode={servicesMode} hasServices={canUseServices} onChange={setServicesChoice} />
                {/* Your services replace any providers picked here, so hide the picker while they apply */}
                {!usingServices && (
                  <ProviderCommandEngine
                    key={`providers-${revision}`}
                    providers={options.providers}
                    onSelect={setKey}
                    defaults={byKey("with_watch_providers")?.name}
                  />
                )}
              </Stack>
            </Section>
          )}

          {closedSections.length > 0 && (
            <Wrap gap={2}>
              {closedSections.map((section) => (
                <Button key={section} size="sm" variant="outline" borderStyle="dashed" rounded="full" onClick={() => openSection(section)}>
                  <LuPlus /> {SECTION_LABELS[section]}
                </Button>
              ))}
            </Wrap>
          )}

          <Stack gap={5}>
            <Button
              alignSelf="flex-start"
              variant="ghost"
              size="sm"
              px={2}
              ml={-2}
              color="fg.muted"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(!moreOpen)}
            >
              More filters
              {moreCount > 0 && <Badge size="xs" colorPalette="orange">{moreCount}</Badge>}
              {moreOpen ? <LuChevronUp /> : <LuChevronDown />}
            </Button>
            {moreOpen && (
              <Stack gap={5}>
                <Field label="Keywords">
                  <KeywordCommandEngine
                    key={`keywords-${revision}`}
                    onSelect={setKey}
                    defaults={byKey("with_keywords")?.name}
                    defaultValue={byKey("with_keywords")}
                    withoutDefaults={byKey("without_keywords")?.name}
                    withoutDefaultValue={byKey("without_keywords")}
                  />
                </Field>
                <Field label="Cast">
                  <CastCommandEngine key={`cast-${revision}`} people={options.people} onSelect={setKey} defaults={byKey("with_cast")?.name} />
                </Field>
                <Field label="Studios">
                  <CompanyCommandEngine
                    key={`companies-${revision}`}
                    onSelect={setKey}
                    defaults={byKey("with_companies")?.name}
                    defaultValue={byKey("with_companies")}
                    withoutDefaults={byKey("without_companies")?.name}
                    withoutDefaultValue={byKey("without_companies")}
                  />
                </Field>
                <Flex gap={5} direction={{ base: "column", sm: "row" }}>
                  <Field label="Country of origin">
                    <CountryCommandEngine key={`country-${revision}`} countries={options.regions} onSelect={setKey} defaults={byKey("with_origin_country")?.name} />
                  </Field>
                  <Field label="Original language">
                    <LanguageCommandEngine key={`language-${revision}`} languages={options.languages} onSelect={setKey} defaults={byKey("with_original_language")?.name} />
                  </Field>
                </Flex>
                <Field label="Runtime">
                  <PresetRange
                    key={`runtime-${revision}`}
                    presets={RUNTIME_PRESETS}
                    current={rangeFilters(filters, "runtime")}
                    onChange={setRangeOf("runtime")}
                    custom={<RuntimeSlider onValueChange={setRangeOf("runtime")} defaults={rangeFilters(filters, "runtime")} />}
                  />
                </Field>
                <Field label="Number of votes">
                  <Box px={2} pb={6}>
                    <RatingCountSlider key={`votes-${revision}`} onValueChange={setRangeOf("ratingCount")} defaults={rangeFilters(filters, "ratingCount")} />
                  </Box>
                </Field>
                <Field label="Leave out genres">
                  <GenreChips
                    genres={options.genres}
                    filterKey="without_genres"
                    filter={byKey("without_genres")}
                    onChange={setKey}
                    disabledIds={genreIds(byKey("with_genres"))}
                  />
                </Field>
              </Stack>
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap={2} flex="1" minW={0}>
      <Text fontSize="xs" fontWeight="medium" color="fg.muted">{label}</Text>
      {children}
    </Stack>
  );
}
