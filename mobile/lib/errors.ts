/**
 * Maps internal Supabase / Postgres errors to safe, user-friendly messages
 * without leaking raw database constraints, table names, or stack traces.
 */
export function safeUserErrorMessage(
  error: unknown,
  fallback = 'We could not complete your request right now. Please try again.',
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : '';

  const lower = raw.toLowerCase();

  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Unable to reach Care & Back servers. Check your internet connection and try again.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to perform this action.';
  }
  if (lower.includes('jwt') || lower.includes('session') || lower.includes('token')) {
    return 'Your session has expired or is invalid. Please sign in again.';
  }
  if (lower.includes('check constraint') || lower.includes('violates')) {
    return 'Please review the entered fields and ensure all values are valid.';
  }
  return fallback;
}
