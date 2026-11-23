import { json, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import { Box, Button, Heading, Text } from "@chakra-ui/react";
import { StreamingSettingsPanel } from "~/features/streaming";
import { getStreamingSettings, getWatchProviders, getWatchRegions } from "~/features/streaming/index.server";
import { getSupabaseServerClient } from "~/utils/supabase.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const headers = new Headers();
  const supabase = getSupabaseServerClient(request, headers);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return json({ signedIn: false as const }, { headers });

  const settings = await getStreamingSettings(user.id, supabase);
  const [regions, providers] = await Promise.all([
    getWatchRegions(),
    // If TMDB fails here, the picker fetches the list itself and shows its own error
    getWatchProviders(settings.watch_region).catch((error) => {
      console.error(error);
      return undefined;
    }),
  ]);

  return json({ signedIn: true as const, settings, regions, providers }, { headers });
};

export const meta: MetaFunction = () => [
  { title: "Settings | Story Arc" },
  { name: "description", content: "Your streaming services and search settings" },
];

export default function SettingsRoute() {
  const data = useLoaderData<typeof loader>();

  if (!data.signedIn) {
    return (
      <Box minH="60vh" display="flex" alignItems="center" justifyContent="center" textAlign="center" p={8}>
        <Box>
          <Heading size="lg" fontWeight="light" mb={3}>Your streaming services</Heading>
          <Text color="fg.muted" mb={5}>Sign in to save your services and search only what you can watch.</Text>
          <Link to="/auth/login">
            <Button colorPalette="orange">Sign in</Button>
          </Link>
        </Box>
      </Box>
    );
  }

  return (
    <Box px={{ base: 4, md: 8 }} py={{ base: 6, md: 10 }} maxW="4xl">
      <Heading as="h1" fontSize={{ base: "3xl", md: "4xl" }} fontWeight="light" letterSpacing="0.08em" mb={8}>
        Settings
      </Heading>
      <StreamingSettingsPanel initialSettings={data.settings} regions={data.regions} initialProviders={data.providers} />
    </Box>
  );
}
