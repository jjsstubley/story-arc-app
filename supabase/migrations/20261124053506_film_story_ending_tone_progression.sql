-- Vocabulary v2 (film-vocabulary.ts). ending_type mixed how an ending feels
-- (happy, tragic) with how it's built (twist, cliffhanger), so it becomes
-- ending_tone (Uplifting ... Bleak) and the build moves to devices. Existing
-- rows keep their old values until the worker regenerates them. Values are
-- checked against the vocabulary by the worker, not SQL enums.
-- ending_tone is a spoiler: show it only to people who have watched the film.
ALTER TABLE public.film_story_profiles RENAME COLUMN ending_type TO ending_tone;

-- How intensity changes over the runtime (Slow-building, Escalating ...).
-- Safe to show. Null until a profile is regenerated.
ALTER TABLE public.film_story_profiles ADD COLUMN progression text;
