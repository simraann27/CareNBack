export const vendorSite = import.meta.env.MODE === 'vendor';

function siteOrigin(configured: string | undefined, port: number) {
  if (!configured) return import.meta.env.DEV ? 'http://127.0.0.1:' + port : '';
  const url = new URL(configured);
  if (url.protocol !== 'https:' && !(import.meta.env.DEV && url.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(url.hostname))) throw Error('Invalid portal origin');
  return url.origin;
}

export const clientOrigin = siteOrigin(import.meta.env.VITE_CLIENT_SITE_URL, 5211);
export const vendorOrigin = siteOrigin(import.meta.env.VITE_VENDOR_SITE_URL, 5213);
// The isolated PostgreSQL review harness serves several synthetic roles on a single origin.
export const combinedReview = import.meta.env.DEV && import.meta.env.MODE === 'review';
export const clientPortal = (combinedReview ? '' : clientOrigin) + '/portal/client';
export const vendorPortal = (combinedReview ? '' : vendorOrigin) + '/portal/provider';
