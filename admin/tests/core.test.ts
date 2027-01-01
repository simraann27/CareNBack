import { venueTime, toInstant } from '../src/lib/bookingTime.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuoteTotals,
  formatCurrencyCents,
  isExpired,
  isExpiringSoon,
  parseDollarsToCents,
  slugify,
} from '../src/lib/format.ts';
import { parseSupabaseError, sanitizeSearchTerm } from '../src/lib/supabaseErrors.ts';

test('calculateQuoteTotals separates agency fees from third-party estimates accurately', () => {
  const result = calculateQuoteTotals([
    { cost_bucket: 'agency_fee', quantity: 1, unit_amount_cents: 99999 },
    { cost_bucket: 'agency_fee', quantity: 2, unit_amount_cents: 15000 },
    { cost_bucket: 'third_party_estimate', quantity: 1, unit_amount_cents: 450000 },
    { cost_bucket: 'third_party_estimate', quantity: 3, unit_amount_cents: 25000 },
  ]);

  assert.equal(result.agencyFeeTotalCents, 129999);
  assert.equal(result.thirdPartyTotalCents, 525000);
  assert.equal(result.grandTotalCents, 654999);
});

test('parseDollarsToCents validates numeric currency input safely', () => {
  assert.equal(parseDollarsToCents('$1,250.50'), 125050);
  assert.equal(parseDollarsToCents('0'), 0);
  assert.equal(parseDollarsToCents('-10'), null);
  assert.equal(parseDollarsToCents('abc'), null);
  assert.equal(parseDollarsToCents(''), null);
});

test('formatCurrencyCents handles USD cents and null custom fees', () => {
  assert.equal(formatCurrencyCents(99999), '$999.99');
  assert.equal(formatCurrencyCents(null), 'Custom');
});

test('slugify normalizes names into valid SQL slugs', () => {
  assert.equal(slugify('Diagnostic Lab & Imaging!'), 'diagnostic-lab-imaging');
  assert.match(slugify('Travel / Transport'), /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('parseSupabaseError flags missing schema and RLS denial accurately', () => {
  const missing = parseSupabaseError({
    code: 'PGRST205',
    message: "Could not find the table 'public.cases' in the schema cache",
  });
  assert.equal(missing.isMissingSchema, true);
  assert.equal(missing.isPermissionDenied, false);

  const denied = parseSupabaseError({
    code: '42501',
    message: 'super admin authorization required to manage privileged admin roles',
  });
  assert.equal(denied.isPermissionDenied, true);
  assert.equal(denied.isMissingSchema, false);
});

test('sanitizeSearchTerm strips PostgREST wildcard characters', () => {
  assert.equal(sanitizeSearchTerm('  Dr. %Smith_,()  '), 'Dr. Smith');
});

test('verification expiry helpers classify past and upcoming dates', () => {
  const yesterday = new Date(Date.now() - 86400_000 * 2).toISOString().slice(0, 10);
  const inTenDays = new Date(Date.now() + 86400_000 * 10).toISOString().slice(0, 10);
  const inYear = new Date(Date.now() + 86400_000 * 365).toISOString().slice(0, 10);

  assert.equal(isExpired(yesterday), true);
  assert.equal(isExpired(inTenDays), false);
  assert.equal(isExpiringSoon(inTenDays, 30), true);
  assert.equal(isExpiringSoon(inYear, 30), false);
});

test('Bookings preserve the venue time independently of the browser time zone', () => {
  assert.equal(toInstant('2027-01-05T09:00', 'Asia/Kolkata'), '2027-01-05T03:30:00.000Z');
  assert.equal(venueTime('2027-07-05T16:00:00Z', 'America/New_York'), '2027-07-05T12:00');
  assert.throws(() => toInstant('2027-03-14T02:30', 'America/New_York'));
});
