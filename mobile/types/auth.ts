export const APP_ROLES = ['client', 'provider', 'agency_admin'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type RoleLoadState = 'idle' | 'loading' | 'ready' | 'error';

export type ProfileLoadState = 'idle' | 'loading' | 'ready' | 'missing' | 'error';

export const ROLE_PRIORITY: readonly AppRole[] = ['agency_admin', 'provider', 'client'];

export function isAppRole(value: unknown): value is AppRole {
  return APP_ROLES.some((role) => role === value);
}

export function resolveHighestRole(roles: readonly AppRole[]): AppRole | null {
  return ROLE_PRIORITY.find((role) => roles.includes(role)) ?? null;
}

export function resolveMobilePortalRoute(
  roles: readonly AppRole[],
): '/(client)' | '/(auth)/portal-unavailable' | null {
  const highestRole = resolveHighestRole(roles);
  if (!highestRole) return null;
  if (highestRole === 'client') return '/(client)';
  return '/(auth)/portal-unavailable';
}
