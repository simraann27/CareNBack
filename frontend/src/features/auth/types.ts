export const APP_ROLES = ['client', 'provider', 'agency_admin'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type RoleLoadState = 'idle' | 'loading' | 'ready' | 'error';

export function isAppRole(value: unknown): value is AppRole {
  return APP_ROLES.some((role) => role === value);
}
