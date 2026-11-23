// Public client-safe API of the streaming feature. Import from "~/features/streaming" only.
export { default as StreamingSettingsPanel } from "./components/streaming-settings-panel";
export { default as ServicesSwitch } from "./components/services-switch";
export { streamingKeys, useSaveStreamingSettings, useStreamingSettings, useWatchProviders } from "./queries";
export {
  DEFAULT_STREAMING_SETTINGS,
  MAX_PROVIDERS,
  SERVICES_PARAM,
  hasServices,
  parseServicesMode,
  resolveServicesMode,
  withServicesMode,
  type ServicesMode,
} from "./services";
export type { StreamingSettings, StreamingSettingsUpdate, WatchAvailability, WatchProvider, WatchRegion } from "./types";
