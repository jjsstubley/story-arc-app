import { resolveEntitlement, type Capability, type Entitlement } from "./capabilities";

/** Whether the current user can use a capability. Always allowed until plans exist. */
export function useEntitlement(capability: Capability): Entitlement {
  return resolveEntitlement(capability);
}
