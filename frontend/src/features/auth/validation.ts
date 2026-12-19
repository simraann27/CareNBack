export const MIN_PASSWORD_LENGTH = 12;

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Include at least one letter and one number.';
  }
  return null;
}

export function authErrorMessage(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : '';
  const normalized = message.toLowerCase();

  if (normalized.includes('email not confirmed')) {
    return 'Your email is not verified yet. Check your inbox or request another verification email.';
  }
  if (normalized.includes('invalid login credentials')) {
    return 'The email address or password is incorrect.';
  }
  if (normalized.includes('already registered')) {
    return 'We could not start registration. Try signing in or resetting your password.';
  }
  return message || 'We could not complete that request. Please try again.';
}
