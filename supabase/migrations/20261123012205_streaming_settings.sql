-- The streaming services a user subscribes to, used to limit search results
-- to films they can watch. Kept apart from user_taste_preferences, whose
-- changes rebuild the taste profile.
CREATE TABLE public.user_streaming_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  -- ISO 3166-1 country code; TMDB's availability data is per country
  watch_region text NOT NULL DEFAULT 'AU' CHECK (watch_region ~ '^[A-Z]{2}$'),
  -- TMDB watch provider ids
  provider_ids integer[] NOT NULL DEFAULT '{}' CHECK (cardinality(provider_ids) <= 50),
  -- Whether searches start limited to these services (the search can still turn it off)
  start_with_my_services boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_streaming_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own streaming settings" ON public.user_streaming_settings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own streaming settings" ON public.user_streaming_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own streaming settings" ON public.user_streaming_settings
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own streaming settings" ON public.user_streaming_settings
  FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_user_streaming_settings_updated_at
  BEFORE UPDATE ON public.user_streaming_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
