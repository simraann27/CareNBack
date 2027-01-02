export const APP_ROLES = ['client'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type RoleLoadState = 'idle' | 'loading' | 'ready' | 'error';

export function isAppRole(value: unknown): value is AppRole {
  return value === 'client';
}

export function resolvePortalPath(roles: readonly AppRole[]) {
  return roles.includes('client') ? '/portal/client/profile' : null;
}

export function resolveCallbackDestination(_flow: string | null, roles: readonly AppRole[]) {
  return resolvePortalPath(roles);
}
