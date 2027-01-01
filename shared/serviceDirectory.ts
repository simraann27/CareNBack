export type DirectoryDetails = {
  directory_city?: string | null;
  directory_phone?: string | null;
  directory_service?: string | null;
  directory_price_cents?: number | null;
  directory_currency?: 'USD' | 'INR' | null;
};

export function publicWebsite(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function startingPrice(item: DirectoryDetails) {
  if (item.directory_price_cents == null || !item.directory_currency) return null;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: item.directory_currency, currencyDisplay: 'code',
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(item.directory_price_cents / 100);
}
