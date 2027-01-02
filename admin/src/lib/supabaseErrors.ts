export type ParsedSupabaseError = {
  message: string;
  isMissingSchema: boolean;
  isPermissionDenied: boolean;
  code: string | null;
};

export function parseSupabaseError(
  error: unknown,
  fallback = 'Operation could not be completed.',
): ParsedSupabaseError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code ?? '')
      : '';
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message ?? '')
        : '';

  const normalized = rawMessage.toLowerCase();
  const isMissingSchema =
    code === '42P01' ||
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    code === '42883' ||
    code === '42703' ||
    normalized.includes('does not exist') ||
    normalized.includes('could not find the table') ||
    normalized.includes('could not find the function') ||
    normalized.includes('schema cache');

  const isPermissionDenied =
    code === '42501' ||
    normalized.includes('permission denied') ||
    normalized.includes('row-level security') ||
    normalized.includes('agency admin role required') ||
    normalized.includes('super admin authorization required');

  let message = rawMessage.trim() || fallback;
  if (isMissingSchema) {
    message =
      rawMessage.trim() ||
      'Required database table or function has not been migrated yet.';
  } else if (isPermissionDenied) {
    message =
      rawMessage.trim() ||
      'You do not have permission to perform this action.';
  }

  return {
    message,
    isMissingSchema,
    isPermissionDenied,
    code: code || null,
  };
}

export function sanitizeSearchTerm(input: string): string {
  return input.trim().replace(/[%_,()]/g, '');
}
