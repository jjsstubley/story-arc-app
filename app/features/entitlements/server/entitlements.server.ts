import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "~/shared/errors";
import { resolveEntitlement, type Capability, type Entitlement } from "../capabilities";

/** The user's entitlement to a capability. Takes the user so plan checks can be added without changing callers. */
export async function getEntitlement(
  userId: string | null,
  capability: Capability,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  supabase?: SupabaseClient
): Promise<Entitlement> {
  return resolveEntitlement(capability);
}

/** Throws a 403 the user can read when they can't use the capability */
export async function requireEntitlement(userId: string | null, capability: Capability, supabase?: SupabaseClient): Promise<void> {
  const { allowed } = await getEntitlement(userId, capability, supabase);
  if (!allowed) {
    throw new AppError("This is a premium feature.", { code: "PREMIUM_REQUIRED", status: 403 });
  }
}
