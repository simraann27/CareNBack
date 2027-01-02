const rawAdminSiteUrl = import.meta.env.VITE_ADMIN_SITE_URL?.trim();
const rawPublicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL?.trim();

function sanitizeHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export const adminEnv = {
  adminSiteUrl: sanitizeHttpUrl(rawAdminSiteUrl),
  publicSiteUrl: sanitizeHttpUrl(rawPublicSiteUrl),
} as const;
