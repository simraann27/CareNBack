import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Link } from 'react-router-dom';
import { Reveal } from '@/components/common/MotionPrimitives';
import { FloatingContourAccent, SectionTransition } from '@/components/common/SectionDecor';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SERVICE_CATEGORIES } from '@/features/public-website/data/services';
import type { InquiryFormState } from '@/types/landing';

type InquiryContactSectionProps = {
  provider?: { id: string; name: string };
  preselectedService: string | null;
  preselectedPlan: string | null;
};

const INITIAL_FORM: InquiryFormState = {
  fullName: '',
  email: '',
  phone: '',
  country: 'United States',
  careFor: 'myself',
  selectedServices: [],
  preferredPlan: '',
  preferredDates: '',
  additionalInfo: '',
  consentAccepted: false,
};

const INPUT_CLASS =
  'mt-2 w-full rounded-xl border border-[#D5CBB8] bg-[#FAF7F2]/90 px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] transition-colors focus:border-[#1F5E5B] focus:outline-none dark:border-white/15 dark:bg-[#0D1924] dark:text-[#F4EFE6] dark:placeholder:text-[#748796] dark:focus:border-[#4CA9A3]';

export function InquiryContactSection({
  provider,
  preselectedService,
  preselectedPlan,
}: InquiryContactSectionProps) {
  const [form, setForm] = useState<InquiryFormState>(INITIAL_FORM);
  const [validationError, setValidationError] = useState<string | null>(null);
  const { session } = useAuth();
  const [request] = useState(() => crypto.randomUUID());
  const [receipt, setReceipt] = useState<{ reference: string; linked: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!preselectedService) return;
    setForm((prev) => ({
      ...prev,
      selectedServices: prev.selectedServices.includes(preselectedService)
        ? prev.selectedServices
        : [...prev.selectedServices, preselectedService],
    }));
  }, [preselectedService]);

  useEffect(() => {
    if (!preselectedPlan) return;
    setForm((prev) => ({
      ...prev,
      preferredPlan: preselectedPlan,
    }));
  }, [preselectedPlan]);

  const toggleService = (serviceTitle: string) => {
    setForm((prev) => {
      const exists = prev.selectedServices.includes(serviceTitle);
      return {
        ...prev,
        selectedServices: exists
          ? prev.selectedServices.filter((s) => s !== serviceTitle)
          : [...prev.selectedServices, serviceTitle],
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim() || !form.country.trim()) {
      setValidationError(
        'Please complete your name, email address, phone/WhatsApp number, and country.',
      );

      return;
    }

    if (!form.consentAccepted) {
      setValidationError('Please consent to storing your inquiry and being contacted.');

      return;
    }

    if (busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('submit_care_inquiry', {
        _request: request,
        _form: provider ? {
          ...form,
          additionalInfo: providerNote + form.additionalInfo,
        } : form,
      });
      if (error || !data?.reference) {
        setValidationError(
          error?.message?.startsWith('Too many requests')
            ? error.message
            : 'We could not submit your inquiry. Check the contact details and try again.',
        );
        return;
      }
      setReceipt(data);
    } catch {
      setValidationError('Connection failed. Retry this form to avoid a duplicate.');
    } finally {
      setBusy(false);
    }
  };

  const providerNote = provider ? 'Requested provider · ' + provider.name.slice(0, 120) + ' (' + provider.id + ')\n' : '';
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="bg-editorial-sage relative overflow-hidden pt-16 sm:pt-20"
    >
      <FloatingContourAccent className="-right-16 top-12 hidden lg:block" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Left column: context */}
          <Reveal className="lg:col-span-5">
            <SectionHeading
              eyebrow="Start Your Inquiry"
              title="Let's Plan Your Medical Journey."
              titleId="contact-heading"
              description="Share your preferred care category, travel timeframe, and whether you are coordinating for yourself or a family member."
            />

            {provider && <p className="mt-6 rounded-xl border border-current/20 p-4 text-sm [overflow-wrap:anywhere]">
              Requesting <strong>{provider.name}</strong>. This inquiry goes to Care &amp; Back for coordination and does not confirm a booking.
            </p>}
            <p className="mt-6 text-sm leading-6">
              Please leave medical records and sensitive diagnostic details out of this form.{' '}
              {session
                ? 'Track this request in My Journey.'
                : 'Save your reference after submitting. Sign in with the same verified email and link the reference in My Journey for assignment.'}
            </p>
          </Reveal>

          {/* Right column: Inquiry form */}
          <Reveal delay={0.08} className="lg:col-span-7">
            {receipt ? (
              <div
                className="card-elevated rounded-2xl p-6 space-y-4"
                role="status"
                ref={(el) => {
                  el?.scrollIntoView({ block: 'center' });
                }}
              >
                <h2 className="font-serif text-2xl">Inquiry received</h2>
                <p>Save your private reference</p>
                <code className="block select-all break-all">{receipt.reference}</code>
                {!receipt.linked && (
                  <p>
                    <Link className="underline" to="/register">
                      Register
                    </Link>{' '}
                    or{' '}
                    <Link className="underline" to="/sign-in">
                      sign in
                    </Link>{' '}
                    with the same verified email. Enter the reference in My Journey so a coordinator
                    can be assigned.
                  </p>
                )}
                {receipt.linked && (
                  <Link className="inline-block underline" to="/portal/client/journey">
                    Track my inquiry
                  </Link>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}

                className="card-elevated rounded-2xl p-6 sm:p-8"
              >
                <div className="mb-6 flex flex-wrap items-center justify-between gap-2 pb-2">
                  <p className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    Concierge Inquiry Form
                  </p>
                  <span className="text-xs font-medium text-[#4A5A65] dark:text-[#A9B7C2]">
                    Care coordination
                  </span>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="inquiry-full-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Full Name <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="inquiry-full-name"
                      minLength={2}
                      maxLength={120}
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      value={form.fullName}
                      onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                      placeholder="Jordan Taylor"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Email Address <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="inquiry-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="name@example.com"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Phone / WhatsApp <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="inquiry-phone"
                      minLength={6}
                      maxLength={32}
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+1 (555) 234-5678"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-country"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Country <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="inquiry-country"
                      name="country"
                      type="text"
                      required
                      autoComplete="country-name"
                      value={form.country}
                      onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Who needs care */}
                <fieldset className="mt-6">
                  <legend className="text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]">
                    Who Needs Care?
                  </legend>
                  <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                    {[
                      { value: 'myself', label: 'Myself' },
                      { value: 'family-member', label: 'Family member' },
                    ].map((option) => (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm transition-colors ${
                          form.careFor === option.value
                            ? 'border-[#1F5E5B] bg-[#DCE7E4]/55 font-medium text-[#10222E] dark:border-[#4CA9A3] dark:bg-[#1F5E5B]/30 dark:text-[#F4EFE6]'
                            : 'border-[#D5CBB8] bg-[#FAF7F2]/85 text-[#4A5A65] dark:border-white/15 dark:bg-[#0D1924] dark:text-[#A9B7C2]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="careFor"
                          value={option.value}
                          checked={form.careFor === option.value}
                          onChange={() =>
                            setForm((prev) => ({
                              ...prev,
                              careFor: option.value as 'myself' | 'family-member',
                            }))
                          }
                          className="accent-[#1F5E5B]"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* Services required */}
                <fieldset className="mt-6">
                  <legend className="text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]">
                    Services Required
                  </legend>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {SERVICE_CATEGORIES.map((category) => {
                      const checked = form.selectedServices.includes(category.title);
                      return (
                        <label
                          key={category.id}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                            checked
                              ? 'border-[#1F5E5B] bg-[#DCE7E4]/55 font-medium text-[#10222E] dark:border-[#4CA9A3] dark:bg-[#1F5E5B]/30 dark:text-[#F4EFE6]'
                              : 'border-[#D5CBB8] bg-[#FAF7F2]/85 text-[#4A5A65] dark:border-white/15 dark:bg-[#0D1924] dark:text-[#A9B7C2]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleService(category.title)}
                            className="accent-[#1F5E5B]"
                          />
                          <span>{category.title}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="inquiry-plan"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Plan Interest (Optional)
                    </label>
                    <select
                      id="inquiry-plan"
                      value={form.preferredPlan}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          preferredPlan: e.target.value,
                        }))
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="">Undecided / Individual Services</option>
                      <option value="Basic">Basic — Starting at $999.99</option>
                      <option value="Popular">Popular — Starting at $2,500</option>
                      <option value="Custom">Custom — Personalized Quote</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-dates"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Preferred Travel Dates
                    </label>
                    <input
                      id="inquiry-dates"
                      maxLength={160}
                      name="preferredDates"
                      type="text"
                      value={form.preferredDates}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          preferredDates: e.target.value,
                        }))
                      }
                      placeholder="e.g., October 2026 (2 weeks)"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <label
                    htmlFor="inquiry-notes"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                  >
                    Additional Information
                  </label>
                  <textarea
                    id="inquiry-notes"
                    maxLength={1200 - providerNote.length}
                    rows={4}
                    value={form.additionalInfo}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        additionalInfo: e.target.value,
                      }))
                    }
                    placeholder="Share general procedure interests, companion count, or accessibility preferences..."
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="mt-5">
                  <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                    <input
                      type="checkbox"
                      checked={form.consentAccepted}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          consentAccepted: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#1F5E5B]"
                    />
                    <span>
                      I consent to Care &amp; Back storing this inquiry and contacting me about care
                      coordination.
                    </span>
                  </label>
                </div>

                {validationError ? (
                  <div
                    role="alert"
                    className="mt-5 rounded-xl border border-[#9E3B33]/35 bg-[#9E3B33]/10 px-4 py-3 text-xs font-medium text-[#7D2922] dark:border-red-400/35 dark:bg-red-950/40 dark:text-red-200"
                  >
                    {validationError}
                  </div>
                ) : null}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button disabled={busy} type="submit" variant="primary" size="lg">
                    {busy ? 'Submitting...' : 'Submit Inquiry'}
                  </Button>
                  <p className="text-xs text-[#4A5A65] dark:text-[#A9B7C2]">
                    No personal details are stored in browser storage.
                  </p>
                </div>
              </form>
            )}
          </Reveal>
        </div>
      </div>

      <SectionTransition variant="wave" fillClassName="fill-[#0E1C26] dark:fill-[#070F16]" />
    </section>
  );
}
