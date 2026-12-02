import { Box, Container, Flex, Heading, Image } from "@chakra-ui/react";
import { LoaderFunction, LoaderFunctionArgs } from "@remix-run/node";
import { json, Outlet, useLoaderData, useLocation } from "@remix-run/react";
// import SearchFeature from "~/components/search/searchFeature";

import { getOfficialMovieGenres } from "~/utils/services/external/tmdb/genres";
import { getSupabaseServerClient } from "~/utils/supabase.server";

import { getMovieProviders } from "~/utils/services/external/tmdb/watch-providers";
import { getPopularPeople } from "~/utils/services/external/tmdb/people";
import { getAvailableLanguages, getAvailableRegions } from "~/utils/services/external/tmdb/configuration";

import InfoPanelWrapper from "../_common/info-panel-wrapper";
import { getPopcornWatchlistWMovies } from "~/features/watchlists/index.server";
import { WatchlistProvider } from "~/components/providers/watchlist-context";
import GlobalSearch from "~/components/search/global-search";
import { MediaPanelProvider } from "~/components/providers/media-provider";
import PopcornDialog from "~/components/user-actions/popcorn/popcorn-dialog";
import AuthButtons from "~/components/auth/auth-buttons";
import HeaderAvatar from "~/components/auth/header-avatar";

import { Panel, PanelGroup } from "react-resizable-panels";
import ArcSidePanel from "~/components/sidepanel/arc-side-panel";
import MobileNav, { MOBILE_NAV_HEIGHT } from "~/components/layout/mobile-nav";
import { decodeValues } from "~/utils/helpers";
import { getGenreCards } from "~/features/discover/index.server";
import { DiscoverProvider } from "~/features/discover";
import DiscoverDialogs from "./discover-dialogs";
import { getStreamingSettings } from "~/features/streaming/index.server";

export const loader: LoaderFunction = async ({ request } : LoaderFunctionArgs) => {
  const headers = new Headers();
  const url = new URL(request.url);
  const filters = url.searchParams.get("filters");
  const sort = url.searchParams.get("sort");
  // const page = url.searchParams.get("page");

  const supabase = getSupabaseServerClient(request, headers);
  const { data: { session } } = await supabase.auth.getSession()

  console.log('_layout session', session)

  let decodedFilters

  if( filters) {
    decodedFilters = decodeValues(filters)
    console.log('_layout chips', decodedFilters)
  }

  const genresPromise = getOfficialMovieGenres();
  // Backdrops are decoration; without them the genre cards still work
  const genreCardsPromise = genresPromise.then((genres) =>
    getGenreCards(genres.genres, supabase).catch((error) => {
      console.error("Couldn't load genre backdrops", error);
      return genres.genres.map((genre: { id: number; name: string }) => ({ id: genre.id, name: genre.name, backdropPath: null }));
    })
  );

  // No `await` inside the array: these all run in parallel
  const [ genres, genreCards, providers, people, regions, languages, popcornWatchlist, streaming ] = await Promise.all([
    genresPromise,
    genreCardsPromise,
    getMovieProviders(),
    getPopularPeople(),
    getAvailableRegions(),
    getAvailableLanguages(),
    getPopcornWatchlistWMovies(request),
    // For the "only my services" switch in the filter panel; optional, so a failure mustn't break the shell
    session
      ? getStreamingSettings(session.user.id, supabase).catch((error) => {
          console.error("Couldn't load streaming settings", error);
          return null;
        })
      : null,
  ]);

  const filterOptions = {
    genres: genres.genres,
    genreCards,
    providers: providers.results,
    people: people.results,
    regions: regions,
    languages: languages,
    sort_by: sort,
    defaults: decodedFilters,
    watchlists: popcornWatchlist ? [popcornWatchlist] : [],
    streaming,
  }

  return json({ session, filterOptions }, { headers });
};

export default function Layout() {
  const location = useLocation();
  const { filterOptions, session } = useLoaderData<typeof loader>();

  console.log('_LAYOUT session', session)

  console.log('Layout decodedFilters', filterOptions.defaults)
  // const ringCss = defineStyle({
  //   outlineWidth: "2px",
  //   outlineColor: "colorPalette.500",
  //   outlineOffset: "2px",
  //   outlineStyle: "solid",
  // })

  return (
    <Container>
      <WatchlistProvider> 
          <MediaPanelProvider> 
          <DiscoverProvider>
            <Flex direction="column" minH="100vh" gap={4} pb={{ base: `calc(${MOBILE_NAV_HEIGHT} + env(safe-area-inset-bottom) + 16px)`, md: 0 }}>
                <Box as="header" pt={4} display="flex" gap={{ base: 2, md: 4 }} alignItems="center">
                    <Box w={{ base: "auto", md: "25%" }} flexShrink={0} alignItems="center">
                      <Heading as="h1" display="flex" alignItems="center" gap={1} > <Box rounded="full" bg="black" p={1} border="1px solid" borderColor="whiteAlpha.200" overflow="hidden"><Image src="/logo.jpg"  width={10} height={10} alt="Brand"/></Box> <Box as="span" hideBelow="sm" fontFamily="'Bungee Hairline', system-ui" fontWeight="semibold">filmarc</Box></Heading>
                    </Box>
                    <GlobalSearch />
                    <Box display="flex" justifyContent="space-between" gap={{ base: 2, md: 4 }} alignItems="center" flexShrink={0}>
                      <PopcornDialog watchlists={filterOptions.watchlists} />
                      {session ? (
                        <HeaderAvatar session={session} />
                      ) : (
                        <AuthButtons />
                      )}
                    </Box>
                </Box>   
                <PanelGroup direction="horizontal" className="main-panel-group">
                  <ArcSidePanel filters={filterOptions} session={session}/>
                  <Box w="8px" display={{ base: "none", md: "block" }} />
                  <Panel className="main-content-panel" defaultSize={50} minSize={20} maxSize={80} order={1}>
                    <Box bgColor="bg.muted" rounded="lg" flex="1" h={{ md: "calc(100vh - 100px)" }} overflowY={{ md: "auto" }}>
                      <Outlet key={location.key} context={{ background: location }} />
                    </Box>
                  </Panel>
                  <InfoPanelWrapper />
                 
                  {/* <SidePanel genres={filterOptions.genres.genres} providers={filterOptions.providers.results} people={filterOptions.people.results} regions={filterOptions.regions} languages={filterOptions.languages} defaults={decodedFilters} sort_by={sort} collections={collections}/> */}
                </PanelGroup>
                <MobileNav filters={filterOptions} session={session} />
            </Flex>
            <DiscoverDialogs filters={filterOptions} signedIn={Boolean(session)} />
          </DiscoverProvider>
          </MediaPanelProvider> 
      </WatchlistProvider>
    </Container>
  );
}