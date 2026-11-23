/** Things a user can be entitled to. Add one here before gating anything new. */
export type Capability = "ai-discovery";

/** Capabilities that will need a paid plan. Shown with a Premium badge. */
export const PREMIUM_CAPABILITIES: readonly Capability[] = ["ai-discovery"];

export interface Entitlement {
  /** Whether the user can use the capability now */
  allowed: boolean;
  /** Whether it's a premium capability (for labelling, whether or not it's allowed) */
  premium: boolean;
}

export function isPremium(capability: Capability): boolean {
  return PREMIUM_CAPABILITIES.includes(capability);
}

/**
 * There are no plans or subscriptions yet, so everyone is allowed everything.
 * This is the single place that decides; when plans exist, check them here
 * (client and server both call it) instead of at each feature.
 */
export function resolveEntitlement(capability: Capability): Entitlement {
  return { allowed: true, premium: isPremium(capability) };
}
