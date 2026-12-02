import OpenAI from "npm:openai@4.73.1";
import {
  ARC_TYPES,
  CHARACTER_ARCS,
  CONFLICTS,
  DEVICES,
  EMOTIONAL_EFFECTS,
  ENDING_TONES,
  MOODS,
  PROGRESSIONS,
  PROTAGONISTS,
  SETTING_SCALES,
  STORY_AXES,
  THEMES,
  VOCAB_VERSION,
  WATCH_CONTEXTS,
} from "../_shared/film-vocabulary.ts";
import type { MovieRow } from "./tmdb.ts";

export const PROFILE_MODEL = "gpt-5.4-mini";
export const EMBEDDING_MODEL = "text-embedding-3-small";
/** Bump when the prompt changes in a way that should regenerate profiles */
const PROMPT_VERSION = 8;

/**
 * Reference films at each end of each axis, so scores mean the same thing
 * across films. Keep these out of the taste COMPARISON_PAIRS: those films are
 * the calibration check (scripts/check-film-profiles.ts).
 */
const AXIS_ANCHORS: Record<(typeof STORY_AXES)[number]["key"], { low: string; high: string }> = {
  ending: { low: "Paddington 2, The Shawshank Redemption", high: "Requiem for a Dream, Million Dollar Baby" },
  pacing: { low: "Paterson, The Assassination of Jesse James", high: "Mad Max: Fury Road, Speed" },
  structure: { low: "Jaws, Little Miss Sunshine", high: "Primer, Mulholland Drive" },
  focus: { low: "Lady Bird, Moonlight", high: "Mission: Impossible – Fallout, The Bourne Identity" },
  tone: { low: "Paddington 2, Mamma Mia!", high: "Come and See, Requiem for a Dream" },
  resolution: { low: "The Sting, The Usual Suspects", high: "Mulholland Drive, Inception" },
};

// Reference films are kept out of the taste COMPARISON_PAIRS, like AXIS_ANCHORS
const ENDING_TONE_DEFINITIONS =
  "How the final act leaves you feeling about where the protagonists end up, whatever the film's overall tone and " +
  "whether or not it's resolved. A twist or open ending still has a tone. " +
  "Uplifting: ends on a clear high of joy, triumph or warmth; the usual tone for crowd-pleasers, family films, " +
  "comedies and adventures where the heroes win (The Intouchables, Hidden Figures). " +
  "Hopeful: the ending is uncertain, costly or only starting to turn, but points toward something better (Children of Men, Room). " +
  "Bittersweet: a real, lasting loss AND a real gain, both substantial; a victory that costs a beloved character " +
  "is bittersweet (La La Land, Lost in Translation). " +
  "Melancholy: quiet sadness or wistfulness about what's gone or never was, without catastrophe (The Remains of the Day, Past Lives). " +
  "Tragic: the protagonists' death, downfall or failure, felt as loss; the usual tone when things end badly (Romeo + Juliet, Brokeback Mountain). " +
  "Bleak: rare. Hopeless or nihilistic, with no meaning or consolation in the loss (The Mist, Funny Games).";

const PROGRESSION_DEFINITIONS =
  "The overall shape of the film's intensity, judged across its whole runtime rather than its climax: nearly every " +
  "film has a climax, so a climax alone doesn't make it Escalating. " +
  "Steady: no sustained rise; the film moves at an even, measured level, as most dramas, romances, character " +
  "studies, comedies and family films do (Lost in Translation, Chef, Amélie). " +
  "Episodic: built from loosely linked episodes, chapters, vignettes or a life told in stages, rather than one " +
  "rising line (Big Fish, Dazed and Confused, The Grand Budapest Hotel). " +
  "Slow-building: a deliberately slow, quiet first half whose tension or dread accumulates to a late peak " +
  "(Hereditary, There Will Be Blood, Jaws). " +
  "Escalating: one plot whose stakes and danger keep climbing from the first act on; thrillers, action, " +
  "disaster and heists (Die Hard, Gravity, Taken). " +
  "Relentless: high intensity almost from the opening to the end, with little let-up (Uncut Gems, 1917, Fury Road).";

const openai = new OpenAI({ apiKey: Deno.env.get("OPENAI_API_KEY") });

const AXIS_SCORE = { type: "integer", enum: [-2, -1, 0, 1, 2] } as const;
const LEVEL = { type: "integer", enum: [0, 1, 2, 3], description: "0 none, 1 low, 2 moderate, 3 high" } as const;
const pickMany = (values: readonly string[], description: string) =>
  ({ type: "array", description, items: { type: "string", enum: [...values] } }) as const;

const profileSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "analysis", "logline", "axes", "arc_type", "character_arc", "ending_tone", "progression", "conflict", "protagonist",
    "moral_complexity", "violence", "tension", "themes", "moods", "emotional_effects", "devices",
    "watch_contexts", "tropes", "setting_era", "setting_scale", "confidence",
  ],
  properties: {
    // Room to think before choosing labels; discarded, never stored (it has spoilers)
    analysis: {
      type: "string",
      description:
        "2-3 plain sentences, written first: how the intensity moves across the whole film (even, episodic, slow " +
        "build, climbing from the start, or intense throughout), and exactly how it ends for the protagonists and how " +
        "that ending feels. Not shown to anyone",
    },
    logline: {
      type: "string",
      description: "One spoiler-free sentence on what kind of story this is: its shape and feel, not its plot events",
    },
    axes: {
      type: "object",
      additionalProperties: false,
      required: STORY_AXES.map((axis) => axis.key),
      properties: Object.fromEntries(
        STORY_AXES.map((axis) => [
          axis.key,
          {
            ...AXIS_SCORE,
            description:
              `-2 = ${axis.low} (like ${AXIS_ANCHORS[axis.key].low}), 2 = ${axis.high} (like ${AXIS_ANCHORS[axis.key].high}). ` +
              "±1 = a clear lean, 0 = balanced or doesn't apply",
          },
        ])
      ),
    },
    arc_type: { type: "string", enum: [...ARC_TYPES] },
    character_arc: { type: "string", enum: [...CHARACTER_ARCS] },
    ending_tone: { type: "string", enum: [...ENDING_TONES], description: ENDING_TONE_DEFINITIONS },
    progression: { type: "string", enum: [...PROGRESSIONS], description: PROGRESSION_DEFINITIONS },
    conflict: { type: "string", enum: [...CONFLICTS], description: "The central conflict" },
    protagonist: { type: "string", enum: [...PROTAGONISTS] },
    moral_complexity: { ...LEVEL, description: "0 clear good vs evil, 3 everyone morally grey" },
    violence: LEVEL,
    tension: LEVEL,
    themes: pickMany(THEMES, "The 2-5 most central themes, most central first"),
    moods: pickMany(MOODS, "The 1-3 dominant moods"),
    emotional_effects: pickMany(EMOTIONAL_EFFECTS, "How it leaves most viewers feeling, 1-3"),
    devices: pickMany(
      DEVICES,
      "Storytelling devices it clearly uses; empty if none. Twist ending only when a late revelation reframes the " +
        "whole story (The Sixth Sense, The Usual Suspects), not for a surprising plot turn or a dark outcome. " +
        "Non-linear timeline only when scenes are shown out of chronological order"
    ),
    watch_contexts: pickMany(WATCH_CONTEXTS, "Situations it suits, 0-3"),
    tropes: { type: "array", items: { type: "string" }, description: "Up to 5 short premise or trope tags, e.g. 'heist', 'fish out of water'" },
    setting_era: { type: "string", description: "When it's set, e.g. '1970s', 'Near future', 'Medieval'" },
    setting_scale: { type: "string", enum: [...SETTING_SCALES] },
    confidence: {
      type: "number",
      description: "0-1: how sure you are of this profile. Below 0.5 if you had little plot detail and don't know the film well",
    },
  },
} as const;

export interface GeneratedProfile {
  logline: string;
  axes: Record<(typeof STORY_AXES)[number]["key"], number>;
  arc_type: string;
  character_arc: string;
  ending_tone: string;
  progression: string;
  conflict: string;
  protagonist: string;
  moral_complexity: number;
  violence: number;
  tension: number;
  themes: string[];
  moods: string[];
  emotional_effects: string[];
  devices: string[];
  watch_contexts: string[];
  tropes: string[];
  setting_era: string;
  setting_scale: string;
  confidence: number;
}

export interface ProfileInput {
  movie: MovieRow;
  genreNames: string[];
  plot: string | null;
}

export async function sourceHash({ movie, plot }: ProfileInput): Promise<string> {
  const source = JSON.stringify([VOCAB_VERSION, PROMPT_VERSION, PROFILE_MODEL, EMBEDDING_MODEL, movie.overview, movie.keywords, plot]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function describeFilm({ movie, genreNames, plot }: ProfileInput): string {
  return [
    `Title: ${movie.title} (${movie.release_date?.slice(0, 4) ?? "year unknown"})`,
    genreNames.length && `Genres: ${genreNames.join(", ")}`,
    movie.keywords.length && `TMDB keywords: ${movie.keywords.slice(0, 30).join(", ")}`,
    movie.overview && `Overview: ${movie.overview}`,
    plot ? `Full plot (Wikipedia):\n${plot}` : "No full plot is available.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateProfile(input: ProfileInput): Promise<GeneratedProfile> {
  const response = await openai.chat.completions.create({
    model: PROFILE_MODEL,
    // GPT-5 models are reasoning models: they only accept the default temperature
    ...(PROFILE_MODEL.startsWith("gpt-5") ? { reasoning_effort: "medium" } : { temperature: 0.2 }),
    messages: [
      {
        role: "system",
        content:
          "You profile films by their story: its arc, how its characters change, how it ends and how it feels. " +
          "Base the profile on the plot you're given. Use your own knowledge of the film only to fill gaps, " +
          "and lower your confidence when you do. Score each axis against the reference films in its description " +
          "and use the full range: give ±2 whenever the film is as clear an example as the references. " +
          "Don't hedge toward 1 or toward 'Bittersweet': use Bittersweet only when the loss and the gain are both substantial. " +
          "Write the analysis first and base the ending tone and progression on it. " +
          "The ending tone is about the ending alone: a dark, harrowing film can still end hopefully, and a happy " +
          "ending can be uplifting or merely hopeful. " +
          "The ending axis is about how the story ends for its protagonists: a crowd-pleasing or romantic ending is " +
          "hopeful (negative) even if the film has sad moments along the way, and an ending where they die or fail is " +
          "bleak (positive) even if their sacrifice saves others. " +
          "The resolution axis is about whether the central question is answered (who did it, what happened, " +
          "whether they succeed): answered is resolved (negative) even when the answer is dark. " +
          "The focus axis: thrillers, action, sci-fi, heists and mysteries are usually plot-driven (positive) even " +
          "with strong characters; give -2 only when there is little external plot and the story is the characters' inner lives.",
      },
      { role: "user", content: describeFilm(input) },
    ],
    response_format: { type: "json_schema", json_schema: { name: "film_story_profile", strict: true, schema: profileSchema } },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error("Empty story profile response");
  // The analysis is scratch space for the model; drop it so it's never stored
  const profile = JSON.parse(content) as GeneratedProfile & { analysis?: string };
  delete profile.analysis;
  // Strict mode can't cap array lengths
  return {
    ...profile,
    themes: profile.themes.slice(0, 5),
    moods: profile.moods.slice(0, 3),
    emotional_effects: profile.emotional_effects.slice(0, 3),
    watch_contexts: profile.watch_contexts.slice(0, 3),
    tropes: profile.tropes.map((trope) => trope.trim().toLowerCase()).filter(Boolean).slice(0, 5),
    confidence: Math.min(1, Math.max(0, profile.confidence)),
  };
}

/**
 * The text that gets embedded. Story qualities only, not plot details or the
 * title, so films are close when their stories feel alike.
 */
export function buildStoryCard(profile: GeneratedProfile, genreNames: string[]): string {
  const axes = STORY_AXES.flatMap((axis) => {
    const score = profile.axes[axis.key];
    if (!score) return [];
    return [`${Math.abs(score) >= 2 ? "strongly" : "somewhat"} ${(score < 0 ? axis.low : axis.high).toLowerCase()}`];
  });
  return [
    profile.logline,
    `${profile.arc_type} story; ${profile.character_arc.toLowerCase()} character arc; ${profile.ending_tone.toLowerCase()} ending.`,
    `Progression: ${profile.progression.toLowerCase()}.`,
    `Conflict with ${profile.conflict.toLowerCase()}; protagonist: ${profile.protagonist.toLowerCase()}.`,
    axes.length > 0 && `Story leanings: ${axes.join("; ")}.`,
    `Themes: ${profile.themes.join(", ")}.`,
    `Mood: ${profile.moods.join(", ")}. Effect on the viewer: ${profile.emotional_effects.join(", ").toLowerCase()}.`,
    profile.devices.length > 0 && `Devices: ${profile.devices.join(", ")}.`,
    profile.tropes.length > 0 && `Tropes: ${profile.tropes.join(", ")}.`,
    genreNames.length > 0 && `Genres: ${genreNames.join(", ")}.`,
    `Setting: ${profile.setting_era}; scale: ${profile.setting_scale.toLowerCase()}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

export async function embed(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({ model: EMBEDDING_MODEL, input: text });
  return response.data[0].embedding;
}
