export const APP_ROLES = ['client', 'provider', 'agency_admin'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type RoleLoadState = 'idle' | 'loading' | 'ready' | 'error';

export const ROLE_PRIORITY: readonly AppRole[] = ['agency_admin', 'provider', 'client'];

export function isAppRole(value: unknown): value is AppRole {
  return APP_ROLES.some((role) => role === value);
}

export function resolveHighestRole(roles: readonly AppRole[]): AppRole | null {
  return ROLE_PRIORITY.find((role) => roles.includes(role)) ?? null;
}
