import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { supabase } from '@/lib/supabase';
import { StatusBadge } from './ui/StatusBadge';
import { SECONDARY_BTN_CLASS } from './ui/SchemaNotice';

type Details = {
  professional_details: Record<string, Record<string, string>>;
  provider_categories: { category_id: string; service_categories: { name: string } }[];
  provider_offerings: {
    id: string;
    name: string;
    description: string;
    availability: string;
    category_id: string;
    fee_cents: number | null;
    currency: string;
  }[];
};

export function VendorDetails({ id, approved }: { id: string; approved: boolean }) {
  const toast = useToast();
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<Details>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void supabase
      .from('provider_profiles')
      .select(
        'professional_details,provider_categories(category_id,service_categories(name)),provider_offerings(id,name,description,category_id,availability,fee_cents,currency)',
      )
      .eq('id', id)
      .abortSignal(controller.signal)
      .single()
      .then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) setError(true);
        else setData(data as unknown as Details);
      });
    return () => controller.abort();
  }, [id]);
  if (error) return <p role="alert">Unable to load professional details.</p>;
  if (!data) return <p role="status">Loading professional details…</p>;
  return (
    <section className="space-y-4 rounded-xl border border-[#e5ddd0] p-4 text-sm dark:border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-xl font-medium">Vendor information</h3>
        {approved && (
          <button
            type="button"
            className={SECONDARY_BTN_CLASS}
            onClick={() => setComposing(!composing)}
          >
            {composing ? 'Cancel' : 'Message vendor'}
          </button>
        )}
      </div>
      {composing && (
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setBusy(true);
            try {
              const { error } = await supabase.rpc('start_vendor_conversation', {
                _provider: id,
                _subject: form.get('subject'),
                _body: form.get('body'),
              });
              if (error) throw error;
              setComposing(false);
              toast.success('Message sent to the vendor portal. Follow up in Support Inbox.');
            } catch {
              toast.error('Could not send your message.');
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            required
            name="subject"
            aria-label="Subject"
            minLength={2}
            maxLength={150}
            placeholder="Subject"
            className="rounded-lg border border-current/20 p-3"
          />
          <textarea
            name="body"
            required
            aria-label="Message to vendor"
            maxLength={4000}
            placeholder="Message to vendor. Exclude patient details."
            className="rounded-lg border border-current/20 p-3"
          />
          <button disabled={busy} className={SECONDARY_BTN_CLASS}>
            Send to vendor
          </button>
        </form>
      )}
      {data.provider_categories.map((c) => (
        <div key={c.category_id}>
          <strong>{c.service_categories?.name}</strong>
          <dl className="mt-2 grid gap-3 sm:grid-cols-2">
            {Object.entries(data.professional_details[c.category_id] ?? {}).map(
              ([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs opacity-70">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ),
            )}
          </dl>
        </div>
      ))}
      {approved && (
        <>
          <h4 className="font-semibold">Services and vendor rates</h4>
          {!data.provider_offerings.length && <p>No services submitted yet.</p>}
          {data.provider_offerings.map((s) => (
            <article key={s.id} className="border-t border-current/10 pt-3">
              <div className="flex flex-wrap justify-between gap-2">
                <strong>{s.name}</strong>
                <StatusBadge status={s.availability} />
              </div>
              <p>
                {
                  data.provider_categories.find((c) => c.category_id === s.category_id)
                    ?.service_categories?.name
                }{' '}
                ·{' '}
                {s.fee_cents == null
                  ? 'Rate on request'
                  : new Intl.NumberFormat('en-IN', {
                      style: 'currency',
                      currency: s.currency,
                    }).format(s.fee_cents / 100)}
              </p>
              <p className="break-words text-xs">{s.description}</p>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
