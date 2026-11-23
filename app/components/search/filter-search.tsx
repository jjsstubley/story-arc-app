import { useEffect, useState, useRef, useCallback } from "react";
import {  Box, Button, Input } from "@chakra-ui/react";
import { Form, useLocation, useNavigate, useSearchParams } from "@remix-run/react";

import GenreCommandEngine from "./CommandEngines/genre";
import KeywordCommandEngine from "./CommandEngines/keyword";
import CastCommandEngine from "./CommandEngines/cast";
import CompanyCommandEngine from "./CommandEngines/company";
import ProviderCommandEngine from "./CommandEngines/provider";
import CountryCommandEngine from "./CommandEngines/country";
import LanguageCommandEngine from "./CommandEngines/language";

import RatingAvgSlider from "./sliders/rating-avg";
import RatingCountSlider from "./sliders/rating-count";
import ReleaseYearSlider from "./sliders/release-year";

import SortMenu from "./filters/sort-menu";

import { GenreInterface } from "~/interfaces/tmdb/genre";
import { FullProviderInterface } from "~/interfaces/tmdb/provider";
import { CountriesInterface, LanguagesInterface } from "~/interfaces/tmdb/configuration";

import { PresetCards } from "./preset-cards";
import RuntimeSlider from "./sliders/runtime";
import { PersonSummaryForInterface } from "~/interfaces/tmdb/people/summary";
import { encodeValues } from "~/utils/helpers";
import {
    SERVICES_PARAM,
    ServicesSwitch,
    hasServices,
    parseServicesMode,
    resolveServicesMode,
    useStreamingSettings,
    withServicesMode,
    type ServicesMode,
    type StreamingSettings,
} from "~/features/streaming";

// Pages whose results follow the "only my services" switch
const SERVICES_PATHS = ['/search/results', '/search/lists'];

interface FilterOptionsProps {
    genres: GenreInterface[], 
    providers: FullProviderInterface[], 
    people: PersonSummaryForInterface[], 
    regions: CountriesInterface[], 
    languages: LanguagesInterface[]
    defaults?: RequestFilterProps[]
    sort_by?: string
    /** The user's saved services; null or absent when signed out */
    streaming?: StreamingSettings | null
}

export interface RequestFilterProps {
    key: string,
    type: string,
    name?: string[],
    value: number | string
    disabled?: boolean
  }

const FilterSearch = ({genres, providers, people, regions, languages, defaults, sort_by, streaming} : FilterOptionsProps) => {
    const location = useLocation()
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // The shared cache picks up changes made on the settings page
    const { data: streamingSettings } = useStreamingSettings({ initialData: streaming ?? undefined, enabled: Boolean(streaming) });
    const canUseServices = hasServices(streamingSettings);
    // On search pages the URL holds the switch (as the server read it); elsewhere it's a choice for the next search
    const onSearchPage = SERVICES_PATHS.includes(location.pathname);
    const [servicesChoice, setServicesChoice] = useState<ServicesMode | null>(null);
    const servicesMode =
      parseServicesMode(searchParams.get(SERVICES_PARAM)) ??
      (onSearchPage ? null : servicesChoice) ??
      resolveServicesMode(null, streamingSettings ?? null);
    const usingServices = canUseServices && servicesMode === 'mine';

    const changeServicesMode = (mode: ServicesMode) => {
      if (onSearchPage) {
        navigate(`${location.pathname}?${withServicesMode(location.search, mode)}`, { replace: true });
      } else {
        setServicesChoice(mode);
      }
    };
    const [isHydrated, setIsHydrated] = useState<boolean>(false);
    const [filters, setFilters] = useState<RequestFilterProps[]>(defaults || []);
  
    const [sort, setSort] = useState(sort_by || "popularity.desc");
    const defaultsRef = useRef<string>('');
    const sortByRef = useRef<string>('');
  
  
    function getDefault(key: string) {
      const defaultFilter = defaults?.find((i) => i.key === key);
      if (defaultFilter) {
        return defaultFilter;
      }
      return null;
  
    }
  
    const updateFilters = (
      payload: RequestFilterProps
    ) => {
      setFilters(prev => {
        const hasItems = payload.name?.length;
        if (!hasItems) {
          // Remove the entry by filtering it out
          return prev.filter((item) => item.key !== payload.key);
        }
    
        // Add or replace the entry
        const updated = [...prev];
        const index = updated.findIndex((item) => item.key === payload.key);
    
    
        if (index !== -1) {
          updated[index] = payload; // Replace existing
        } else {
          updated.push(payload); // Add new
        }
    
        return updated;
      });
    };
  
    const updateSliderFilter = (
      type: string,
      values: RequestFilterProps[]// Adjusted type to match the expected structure
    ) => {
  
      setFilters(prev => {
        const updated = [
          // Keep only previous filters whose type is still in the new values
          ...prev.filter(p => !p.type.includes(type)),
          // Add any new filters not already included
          ...values
        ];
    
        return updated;
      });
    };

  
  
    const triggerSearchUpdate = useCallback(() => { 
      const newParams = new URLSearchParams(location.search);
  
      const serializedFilters = encodeValues(filters) 
  
      newParams.set("page", '1');
      newParams.set("sort", sort.toString());
      if (serializedFilters) {
        newParams.set('filters', serializedFilters)
      } else {
        newParams.delete("filters"); // ✅ Remove the param if no filters
      }
  
      navigate(`${location.pathname}?${newParams.toString()}`, { replace: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, [filters, sort, location.search, location.pathname, navigate]);
  
    // Sync state with URL parameters on initial mount only (URL → state)
    // After hydration, local state is the source of truth and updates URL via triggerSearchUpdate
    useEffect(() => {
        const defaultsString = JSON.stringify(defaults || []);
        if (defaultsString !== defaultsRef.current) {
            defaultsRef.current = defaultsString;
            // Only sync from defaults on initial mount (before hydration)
            // After hydration, local state controls the URL updates
            if (!isHydrated) {
                if (defaults) {
                    setFilters(defaults);
                } else {
                    setFilters([]);
                }
            }
            // If already hydrated, just update the ref to track latest defaults
            // but don't overwrite state to prevent resetting filters
        }
    }, [defaults, isHydrated]);

    useEffect(() => {
        if (sort_by && sort_by !== sortByRef.current) {
            sortByRef.current = sort_by;
            setSort(sort_by);
        }
    }, [sort_by]);

    // Update URL when filters or sort change (state → URL)
    useEffect(() => {
        if (isHydrated && (location.pathname === '/search/results' || location.pathname.includes('/genres/') || location.pathname.includes('/search/lists'))) {
            triggerSearchUpdate()
        } else {
            setIsHydrated(true);
        }
    }, [isHydrated, location.pathname, triggerSearchUpdate]);
    
  return (
    <Box display="flex" flexDirection="column" gap={4}>
      <GenreCommandEngine 
        genres={genres} 
        onSelect={(i) => updateFilters(i)} 
        defaults={getDefault('with_genres')?.name} 
        defaultValue={getDefault('with_genres') || undefined} 
        withoutDefaults={getDefault('without_genres')?.name}
        withoutDefaultValue={getDefault('without_genres') || undefined}
        disabled={getDefault('with_genres')?.disabled || false}
      />
      <KeywordCommandEngine 
        onSelect={(i) => updateFilters(i)} 
        defaults={getDefault('with_keywords')?.name} 
        defaultValue={getDefault('with_keywords') || undefined}
        withoutDefaults={getDefault('without_keywords')?.name}
        withoutDefaultValue={getDefault('without_keywords') || undefined}
      />
      <CastCommandEngine people={people} onSelect={(i) => updateFilters(i) } defaults={getDefault('with_cast')?.name}/>
      <CompanyCommandEngine 
        onSelect={(i) => updateFilters(i)} 
        defaults={getDefault('with_companies')?.name} 
        defaultValue={getDefault('with_companies') || undefined}
        withoutDefaults={getDefault('without_companies')?.name}
        withoutDefaultValue={getDefault('without_companies') || undefined}
      />

      <Box mb={8}>
          <RatingAvgSlider onValueChange={(e) => updateSliderFilter('ratingAvg', e)} defaults={defaults?.filter((i) => i.type.includes('ratingAvg'))}/>
      </Box>
      <Box mb={8}>
          <RatingCountSlider onValueChange={(e) => updateSliderFilter('ratingCount', e)} defaults={defaults?.filter((i) => i.type.includes('ratingCount'))}/>
      </Box>
      <Box mb={8}>
          <ReleaseYearSlider onValueChange={(e) => updateSliderFilter('releaseYear', e)} defaults={defaults?.filter((i) => i.type.includes('releaseYear'))}/>
      </Box>
      <Box mb={8}>
          <RuntimeSlider onValueChange={(e) => updateSliderFilter('runtime', e)} defaults={defaults?.filter((i) => i.type.includes('runtime'))}/>
      </Box>
      <ServicesSwitch mode={servicesMode} hasServices={canUseServices} onChange={changeServicesMode} />
      {/* Your services replace any providers picked here, so hide the picker while they apply */}
      {!usingServices && (
        <ProviderCommandEngine providers={providers} onSelect={(i) => updateFilters(i) } defaults={getDefault( 'with_watch_providers')?.name}/>
      )}
      <CountryCommandEngine countries={regions} onSelect={(i) => updateFilters(i) } defaults={getDefault('with_origin_country')?.name}/>
      <LanguageCommandEngine languages={languages} onSelect={(i) => updateFilters(i) } defaults={getDefault('with_original_language')?.name}/>
      <SortMenu value={sort} label='Sort by' onChange={(val) => setSort(val[0])}/>
      <PresetCards />
      <Box mt={8}>
          <Form
          method="get"
          action="/search/lists"
          >
              <Input type="hidden" name="sort" value={sort} />
              <Input type="hidden" name="filters" value={encodeValues(filters)} />
              {canUseServices && <Input type="hidden" name={SERVICES_PARAM} value={servicesMode} />}
              <Button type="submit" width="100%">Search</Button>
          </Form>
      </Box>
    </Box>
  );
};

export default FilterSearch;
