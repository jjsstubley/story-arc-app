import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notifyError } from "~/shared/ui/notify";
import { fetchStreamingSettings, fetchWatchProviders, saveStreamingSettings } from "./api";
import type { StreamingSettings, StreamingSettingsUpdate, WatchProvider } from "./types";

export const streamingKeys = {
  all: ["streaming"] as const,
  settings: () => [...streamingKeys.all, "settings"] as const,
  providers: (region: string) => [...streamingKeys.all, "providers", region] as const,
  save: () => [...streamingKeys.all, "save"] as const,
};

export function useStreamingSettings({ initialData, enabled = true }: { initialData?: StreamingSettings; enabled?: boolean } = {}) {
  return useQuery({
    queryKey: streamingKeys.settings(),
    queryFn: ({ signal }) => fetchStreamingSettings(signal),
    initialData,
    enabled,
  });
}

/** Streaming services offered in a region; they rarely change */
export function useWatchProviders(region: string, { initialData }: { initialData?: WatchProvider[] } = {}) {
  return useQuery({
    queryKey: streamingKeys.providers(region),
    queryFn: ({ signal }) => fetchWatchProviders(region, signal),
    initialData,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

/**
 * Saves a partial update optimistically. Taps can come quickly (picking
 * several services), so the cache only resyncs once the last save settles.
 */
export function useSaveStreamingSettings() {
  const queryClient = useQueryClient();
  const queryKey = streamingKeys.settings();
  const mutationKey = streamingKeys.save();

  return useMutation({
    mutationKey,
    mutationFn: (update: StreamingSettingsUpdate) => saveStreamingSettings(update),

    onMutate: async (update) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<StreamingSettings>(queryKey);
      if (previous) queryClient.setQueryData<StreamingSettings>(queryKey, { ...previous, ...update });
      return { previous };
    },

    onError: (error, _update, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      notifyError("Couldn't save your streaming services", error);
    },

    onSettled: () => {
      // This mutation still counts as pending here
      if (queryClient.isMutating({ mutationKey }) === 1) {
        return queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
