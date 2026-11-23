// Public client-safe API of the entitlements feature. Import from "~/features/entitlements" only.
// There's no subscription system yet: every capability is allowed, premium ones are labelled.
export { default as PremiumBadge } from "./components/premium-badge";
export { default as PremiumNotice } from "./components/premium-notice";
export { useEntitlement } from "./hooks";
export { PREMIUM_CAPABILITIES, isPremium, type Capability, type Entitlement } from "./capabilities";
