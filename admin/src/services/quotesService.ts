import { calculateQuoteTotals } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  CostBucket,
  InvoiceRow,
  QuoteItemRow,
  QuoteItemType,
  QuoteRow,
} from '@/types/database';

export async function listQuotesAndInvoices(): Promise<{
  quotes: QuoteRow[];
  invoices: InvoiceRow[];
  error: string | null;
  missingSchema: boolean;
}> {
  const [quotesRes, invRes] = await Promise.allSettled([
    supabase
      .from('quotes')
      .select('*')
      .order('updated_at', { ascending: false }),
    supabase
      .from('invoices')
      .select('*')
      .order('issued_at', { ascending: false }),
  ]);

  if (quotesRes.status === 'fulfilled' && quotesRes.value.error) {
    const parsed = parseSupabaseError(quotesRes.value.error);
    return {
      quotes: [],
      invoices: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  if (quotesRes.status === 'rejected') {
    const parsed = parseSupabaseError(quotesRes.reason);
    return {
      quotes: [],
      invoices: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }

  return {
    quotes: (quotesRes.value.data ?? []) as QuoteRow[],
    invoices:
      invRes.status === 'fulfilled' && !invRes.value.error
        ? ((invRes.value.data ?? []) as InvoiceRow[])
        : [],
    error: null,
    missingSchema: false,
  };
}

export async function fetchQuoteItems(quoteId: string): Promise<QuoteItemRow[]> {
  const { data, error } = await supabase
    .from('quote_items')
    .select('*')
    .eq('quote_id', quoteId)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(parseSupabaseError(error).message);
  return (data ?? []) as QuoteItemRow[];
}

export type QuoteDraftItemInput = {
  cost_bucket: CostBucket;
  item_type: QuoteItemType;
  description: string;
  quantity: number;
  unit_amount_cents: number;
  service_id?: string | null;
  package_id?: string | null;
  provider_profile_id?: string | null;
};

export async function createOrVersionQuote(input: {
  caseId: string;
  clientProfileId: string;
  version: number;
  validUntil: string | null;
  notes: string | null;
  items: QuoteDraftItemInput[];
  createdBy: string | null;
}): Promise<QuoteRow> {
  const totals = calculateQuoteTotals(input.items);

  const { data: quoteData, error: quoteErr } = await supabase
    .from('quotes')
    .insert({
      case_id: input.caseId,
      client_profile_id: input.clientProfileId,
      version: Math.max(1, input.version),
      status: 'draft',
      currency: 'USD',
      agency_fee_total_cents: totals.agencyFeeTotalCents,
      third_party_estimate_cents: totals.thirdPartyTotalCents,
      grand_total_cents: totals.grandTotalCents,
      valid_until: input.validUntil || null,
      notes: input.notes?.trim() || null,
      created_by: input.createdBy,
    })
    .select('*')
    .single();

  if (quoteErr) throw new Error(parseSupabaseError(quoteErr).message);
  const quote = quoteData as QuoteRow;

  if (input.items.length > 0) {
    const { error: itemsErr } = await supabase.from('quote_items').insert(
      input.items.map((item, idx) => ({
        quote_id: quote.id,
        cost_bucket: item.cost_bucket,
        item_type: item.item_type,
        description: item.description.trim(),
        quantity: Math.max(1, Math.floor(item.quantity)),
        unit_amount_cents: Math.max(0, Math.round(item.unit_amount_cents)),
        line_total_cents:
          Math.max(1, Math.floor(item.quantity)) *
          Math.max(0, Math.round(item.unit_amount_cents)),
        service_id: item.service_id ?? null,
        package_id: item.package_id ?? null,
        provider_profile_id: item.provider_profile_id ?? null,
        sort_order: idx,
      })),
    );
    if (itemsErr) throw new Error(parseSupabaseError(itemsErr).message);
  }

  await supabase.rpc('recalculate_quote_totals', { _quote_id: quote.id });
  await supabase.rpc('log_admin_audit', {
    _action: 'quote.created',
    _entity_type: 'quote',
    _entity_id: quote.id,
    _summary: `Created quote ${quote.quote_number} v${quote.version}`,
    _metadata: {
      agency_fee_cents: totals.agencyFeeTotalCents,
      third_party_cents: totals.thirdPartyTotalCents,
    },
    _severity: 'info',
  });

  return quote;
}

export async function publishQuote(quoteId: string) {
  const { error } = await supabase.rpc('publish_quote', { _quote: quoteId });
  if (error) throw new Error(parseSupabaseError(error).message);
}
