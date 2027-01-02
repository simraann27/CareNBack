import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { clientPortal } from '@/lib/portalSites';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import './vendor.css';
import { BusinessFields } from './BusinessFields';
import { submitFile } from './vendorApi';
import { Building2, FileCheck2, RefreshCw } from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import { loadProvider } from './providerApi';

const panel =
  'rounded-2xl border border-[#e5ddcf] bg-[#fdfbf7] p-5 sm:p-7 dark:border-white/10 dark:bg-[#132530]';
const button =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#1f5e5b] px-5 py-3 text-sm font-medium text-white hover:bg-[#164946] disabled:opacity-50';
type RecordSet = Awaited<ReturnType<typeof loadProvider>>;

export default function ProviderPage({ onCheckAccess }: { onCheckAccess: () => void }) {
  const { session } = useAuth();
  return session ? <Provider key={session.user.id} owner={session.user.id} onCheckAccess={onCheckAccess} /> : null;
}

function Provider({ owner, onCheckAccess }: { owner: string; onCheckAccess: () => void }) {
  const [result, setResult] = useState<RecordSet>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    loadProvider(owner)
      .then((value) => {
        if (current) setResult(value);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [owner, revision]);

  function reload() {
    onCheckAccess();
    setResult(undefined);
    setError('');
    setRevision((n) => n + 1);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData(e.currentTarget);
      await submitFile(owner, form, true);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Check your application and retry.');
    } finally {
      setBusy(false);
    }
  }
  const p = result?.data;
  const approved = p?.approval_status === 'approved';
  const corrections = p?.approval_status === 'pending' && !!p.correction_requested_at;
  const canApply = result && (!p || corrections);
  const active = result?.categories.filter((c) =>
    p?.provider_categories.some((item) => item.category_id === c.id),
  );
  const content = (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 space-y-6 text-[#10222e] dark:text-[#f4efe6] [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link className="underline" to={clientPortal}>Return to client portal</Link>
        <SignOutButton className="underline" />
      </div>
      <PortalPageHeader
        eyebrow="Care & Back · Provider network"
        title="Vendor setup"
        description={p?.approval_status === 'pending' && !corrections
          ? 'Your application is under review. Document verification is one step. Your vendor dashboard will open automatically after the agency approves your application.'
          : 'Choose your provider type and submit your credentials for agency approval.'}
        action={
          <button className={button} disabled={busy} onClick={reload}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />
      {!result && !error && <p role="status">Loading your profile…</p>}
      {p && (
        <>
          <section className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
            <div className="rounded-2xl bg-[#102b35] p-6 text-white">
              <div className="flex items-center gap-2 text-sm text-teal-100">
                <Building2 size={18} />
                {corrections ? (
                  'Changes requested'
                ) : p.approval_status === 'pending' ? (
                  'Under review'
                ) : (
                  <span className="capitalize">{p.approval_status}</span>
                )}
              </div>
              <h2 className="my-4 break-words font-serif text-3xl">{p.business_name}</h2>
              <p className="break-words text-sm">
                {[p.city_label, p.contact_phone].filter(Boolean).join(' · ')}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {active?.map((c) => (
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs" key={c.id}>
                    {c.name}
                  </span>
                ))}
              </div>
            </div>
            <div className={panel}>
              <h2 className="font-serif text-xl">Public listing</h2>
              <p className="my-2 font-medium">
                {approved && result?.listing?.is_published ? 'Published' : 'Hidden'}
              </p>
              <p className="text-sm opacity-80">
                {result?.listing?.description ||
                  'The agency reviews and publishes listings separately.'}
              </p>
              {p.verification_expires_at && (
                <p className="mt-3 text-sm">Verification expires {p.verification_expires_at}</p>
              )}
              {approved && <p role="status">Checking dashboard access…</p>}
            </div>
          </section>
          {corrections && (
            <div className={panel}>
              <h2 className="font-semibold">Requested changes</h2>
              <p className="mt-2 whitespace-pre-wrap break-words">{p.correction_notes}</p>
            </div>
          )}
          <section className={panel}>
            <h2 className="flex items-center gap-2 font-serif text-xl">
              <FileCheck2 size={20} /> Credentials
            </h2>
            {!p.provider_documents.length && (
              <p className="mt-3 text-sm">No credentials on file.</p>
            )}
            {p.provider_documents.map((doc) => (
              <div
                key={doc.id}
                className="mt-3 flex flex-wrap justify-between gap-2 border-t border-current/10 pt-3 text-sm"
              >
                <span className="break-all">{doc.file_name}</span>
                <span className="font-medium capitalize">{doc.verification_status}</span>
              </div>
            ))}
          </section>
        </>
      )}
      {canApply && (
        <form onSubmit={submit} className={panel + ' vendor-form space-y-6 text-sm font-medium'}>
          <h2 className="font-serif text-2xl">Business details</h2>
          <BusinessFields
            key={p?.id ?? 'new'}
            categories={result.categories}
            profile={p}
            selected={active?.map((c) => c.id) ?? []}
          />
          <label className="block">
            Registration or professional credential
            <input
              type="file"
              required
              name="file"
              accept="application/pdf,image/png,image/jpeg"
              className="file:mr-3 file:font-medium"
            />
            <span className="mt-2 block font-normal opacity-80">
              PDF, JPEG or PNG up to 10 MB. Exclude patient records.
            </span>
          </label>
          <button className={button} disabled={busy || !result.categories.length}>
            {busy ? 'Submitting…' : corrections ? 'Resubmit application' : 'Submit for review'}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-900">
          {error}
        </p>
      )}
    </main>
  );
  return content;
}
