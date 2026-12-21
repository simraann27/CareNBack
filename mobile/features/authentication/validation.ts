export const MIN_PASSWORD_LENGTH = 12;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Include at least one letter and one number.';
  }
  return null;
}

export function validateRegistrationInput(input: {
  fullName: string;
  email: string;
  countryCode: string;
  phone: string;
  password: string;
  confirmation: string;
}): string | null {
  if (input.fullName.trim().length < 2) {
    return 'Enter your full name.';
  }
  const emailIssue = validateEmail(input.email);
  if (emailIssue) return emailIssue;

  if (!/^[A-Z]{2}$/.test(input.countryCode.trim().toUpperCase())) {
    return 'Enter a valid two-letter ISO country code, such as US or GB.';
  }
  if (input.phone.trim() && !/^\+?[0-9().\s-]{6,24}$/.test(input.phone.trim())) {
    return 'Enter a valid international phone number or leave it blank.';
  }
  const passwordIssue = validatePassword(input.password);
  if (passwordIssue) return passwordIssue;

  if (input.password !== input.confirmation) {
    return 'Your passwords do not match.';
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
    return 'An account with this email may already exist. Try signing in or resetting your password.';
  }
  if (normalized.includes('same password') || normalized.includes('different from the old password')) {
    return 'Choose a new password that differs from your previous password.';
  }
  if (normalized.includes('expired') || normalized.includes('otp_expired')) {
    return 'This verification or reset link has expired. Request a new email and try again.';
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (normalized.includes('network') || normalized.includes('fetch')) {
    return 'Unable to reach the authentication server. Check your internet connection.';
  }
  return 'We could not complete that request. Please try again.';
}
