// Readable story descriptors for the movie page, derived from a film's story
// profile. Labels live here, not in the profile, so they can be reworded
// without regenerating anything. Client and server safe.

import type { FilmStoryProfile, StoryDescriptor, StoryDescriptors } from "./types";
import { CHARACTER_ARCS, ENDING_TONES, PROGRESSIONS } from "./vocabulary";

/** Below this the profile is mostly guesswork, so the page shows nothing */
const MIN_CONFIDENCE = 0.5;
const MAX_MOODS = 2;

/** How the protagonist changes, in words for viewers. Ensemble films have no single journey. */
const JOURNEY_LABELS: Record<(typeof CHARACTER_ARCS)[number], string | null> = {
  "Positive change": "Transformative",
  "Fall or corruption": "Downfall",
  Disillusionment: "Disillusionment",
  "Flat (changes the world, not themselves)": "Steadfast",
  Redemption: "Redemptive",
  "Ensemble (no single arc)": null,
};

function isOneOf<T extends string>(values: readonly T[], value: string | null): value is T {
  return value !== null && (values as readonly string[]).includes(value);
}

function shape(profile: FilmStoryProfile): string[] {
  const values: string[] = [];
  if (isOneOf(PROGRESSIONS, profile.progression)) values.push(profile.progression);
  // Only the clear cases: most films lean one way, so ±1 says little
  if (profile.axis_focus === -2) values.push("Character-driven");
  if (profile.axis_focus === 2) values.push("Plot-driven");
  if (profile.axis_structure === 2) values.push("Non-linear");
  return values;
}

/** The protagonist's journey; ensemble films have none, so their story arc ("Rebirth") stands in */
function journey(profile: FilmStoryProfile): string[] {
  const label = isOneOf(CHARACTER_ARCS, profile.character_arc) ? JOURNEY_LABELS[profile.character_arc] : null;
  const value = label ?? profile.arc_type;
  return value ? [value] : [];
}

function ending(profile: FilmStoryProfile): string[] {
  // Profiles from before vocabulary v2 still hold the old ending types ("Happy", "Twist")
  const tone = isOneOf(ENDING_TONES, profile.ending_tone) ? profile.ending_tone : null;
  if (!tone) return [];
  // Most films are fully resolved, so only an open ending is worth saying
  return profile.axis_resolution >= 1 ? [tone, "Left open"] : [tone];
}

/**
 * Up to four lines: Feel and Shape are safe to show; Journey and Ending are
 * spoilers, for people who have watched the film. Null when the profile is
 * too uncertain to show.
 */
export function describeStory(profile: FilmStoryProfile): StoryDescriptors | null {
  if (profile.confidence < MIN_CONFIDENCE) return null;

  const descriptors: StoryDescriptor[] = [
    { label: "Feel", values: profile.moods.slice(0, MAX_MOODS), spoiler: false },
    { label: "Shape", values: shape(profile), spoiler: false },
    { label: "Journey", values: journey(profile), spoiler: true },
    { label: "Ending", values: ending(profile), spoiler: true },
  ];
  return { logline: profile.logline, descriptors: descriptors.filter((descriptor) => descriptor.values.length > 0) };
}
