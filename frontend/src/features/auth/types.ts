import { vendorSite } from '@/lib/portalSites';

export const APP_ROLES = ['client', 'provider'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type RoleLoadState = 'idle' | 'loading' | 'ready' | 'error';

export const ROLE_PRIORITY: readonly AppRole[] = vendorSite ? ['provider'] : ['client', 'provider'];

export const PORTAL_PATHS: Record<AppRole, string> = {
  provider: '/portal/provider',
  client: '/portal/client',
};

export function isAppRole(value: unknown): value is AppRole {
  return APP_ROLES.some((role) => role === value);
}

/** Resolves the highest-priority portal path for the user's assigned roles. */
export function resolvePortalPath(roles: readonly AppRole[]): string | null {
  const highestRole = ROLE_PRIORITY.find((role) => roles.includes(role));
  return highestRole ? PORTAL_PATHS[highestRole] : null;
}

/** Resolves the post-callback dashboard route for email verification or OAuth sign-in. */
export function resolveCallbackDestination(
  flow: string | null,
  roles: readonly AppRole[],
): string | null {
  if (!roles.length) return null;
  if (flow === 'signup' && roles.includes('client')) {
    return PORTAL_PATHS.client;
  }
  return resolvePortalPath(roles);
}
