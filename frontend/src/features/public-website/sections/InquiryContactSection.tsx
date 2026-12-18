import { useEffect, useState, type FormEvent } from 'react';
import { Info, Lock, Mail, MapPin, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal } from '@/components/common/MotionPrimitives';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SERVICE_CATEGORIES } from '@/features/public-website/data/services';
import type { InquiryFormState } from '@/types/landing';

type InquiryContactSectionProps = {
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

export function InquiryContactSection({
  preselectedService,
  preselectedPlan,
}: InquiryContactSectionProps) {
  const [form, setForm] = useState<InquiryFormState>(INITIAL_FORM);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uiPreviewNotice, setUiPreviewNotice] = useState(false);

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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.country.trim()
    ) {
      setValidationError(
        'Please complete your name, email address, phone/WhatsApp number, and country.',
      );
      setUiPreviewNotice(false);
      return;
    }

    if (!form.consentAccepted) {
      setValidationError(
        'Please acknowledge the privacy policy and contact consent checkbox before continuing.',
      );
      setUiPreviewNotice(false);
      return;
    }

    // UI-only phase: do not store personal data locally or simulate a fake submission.
    setUiPreviewNotice(true);
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="bg-[#FDFBF7] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Left column: context + contact details placeholders */}
          <Reveal className="lg:col-span-5">
            <SectionHeading
              eyebrow="Start Your Inquiry"
              title="Let's Plan Your Medical Journey."
              description="Share your preferred care category, travel timeframe, and whether you are coordinating for yourself or a family member."
            />
            <h3 id="contact-heading" className="sr-only">
              Inquiry and Contact Form
            </h3>

            <div className="mt-8 space-y-4 rounded-sm border border-[#E4DCCE] bg-[#FDFBF7] p-6">
              <h4 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#1F5E5B]">
                Direct Contact (Placeholder Details)
              </h4>

              <div className="flex items-start gap-3 pt-2">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-[#10222E]">
                    Concierge Email (Placeholder)
                  </p>
                  <p className="text-sm text-[#4A5A65]">
                    concierge@careandback.example
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MessageSquare
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-[#10222E]">
                    WhatsApp Concierge Desk (Placeholder)
                  </p>
                  <p className="text-sm text-[#4A5A65]">+1 (555) 010-0000</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-[#10222E]">
                    Coordination Region
                  </p>
                  <p className="text-sm text-[#4A5A65]">
                    Delhi NCR, India · Supporting US-Based Clients
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-sm border border-[#E4DCCE] bg-[#F3EDE3]/70 p-5 text-xs leading-relaxed text-[#4A5A65]">
              <Lock
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B]"
                aria-hidden="true"
              />
              <p>
                <strong className="font-semibold text-[#10222E]">
                  Privacy Notice:
                </strong>{' '}
                Please avoid entering sensitive diagnostic records in this
                initial public inquiry preview. Backend inquiry routing and
                protected document upload are part of the upcoming platform
                integration phase.
              </p>
            </div>
          </Reveal>

          {/* Right column: UI-only Inquiry Form */}
          <Reveal delay={0.08} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-sm border border-[#D8CEBC] bg-[#FDFBF7] p-6 shadow-sm sm:p-8"
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DCCE] pb-4">
                <p className="font-serif text-2xl font-medium text-[#10222E]">
                  Concierge Inquiry Form
                </p>
                <span className="text-xs font-medium text-[#4A5A65]">
                  UI Preview · Backend Integration Pending
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="inquiry-full-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#10222E]"
                  >
                    Full Name <span className="text-[#1F5E5B]">*</span>
                  </label>
                  <input
                    id="inquiry-full-name"
                    name="fullName"
                    type="text"
                    required
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    placeholder="Jordan Taylor"
                    className="mt-2 w-full rounded-sm border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] focus:border-[#1F5E5B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="inquiry-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#10222E]"
                  >
                    Email Address <span className="text-[#1F5E5B]">*</span>
                  </label>
                  <input
                    id="inquiry-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="name@example.com"
                    className="mt-2 w-full rounded-sm border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] focus:border-[#1F5E5B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="inquiry-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#10222E]"
                  >
                    Phone / WhatsApp <span className="text-[#1F5E5B]">*</span>
                  </label>
                  <input
                    id="inquiry-phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="+1 (555) 234-5678"
                    className="mt-2 w-full rounded-sm border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] focus:border-[#1F5E5B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="inquiry-country"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#10222E]"
                  >
                    Country <span className="text-[#1F5E5B]">*</span>
                  </label>
                  <input
                    id="inquiry-country"
                    name="country"
                    type="text"
                    required
                    autoComplete="country-name"
                    value={form.country}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, country: e.target.value }))
                    }
                    className="mt-2 w-full rounded-sm border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] focus:border-[#1F5E5B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Who needs care */}
              <fieldset className="mt-6">
                <legend className="text-xs font-semibold uppercase tracking-wider text-[#10222E]">
                  Who Needs Care?
                </legend>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  {[
                    { value: 'myself', label: 'Myself' },
                    { value: 'family-member', label: 'Family member' },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-sm border px-4 py-2.5 text-sm transition-colors ${
                        form.careFor === option.value
                          ? 'border-[#1F5E5B] bg-[#DCE7E4]/50 font-medium text-[#10222E]'
                          : 'border-[#D5CBB8] bg-[#FAF7F2] text-[#4A5A65]'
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
                <legend className="text-xs font-semibold uppercase tracking-wider text-[#10222E]">
                  Services Required
                </legend>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {SERVICE_CATEGORIES.map((category) => {
                    const checked = form.selectedServices.includes(
                      category.title,
                    );
                    return (
                      <label
                        key={category.id}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-sm border px-3.5 py-2 text-xs transition-colors ${
                          checked
                            ? 'border-[#1F5E5B] bg-[#DCE7E4]/50 font-medium text-[#10222E]'
                            : 'border-[#D5CBB8] bg-[#FAF7F2] text-[#4A5A65]'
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
                    className="block text-xs font-semibold uppercase tracking-wider text-[#10222E]"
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
                    className="mt-2 w-full rounded-sm border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] focus:border-[#1F5E5B] focus:outline-none"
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
                    className="block text-xs font-semibold uppercase tracking-wider text-[#10222E]"
                  >
                    Preferred Travel Dates
                  </label>
                  <input
                    id="inquiry-dates"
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
                    className="mt-2 w-full rounded-sm border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] focus:border-[#1F5E5B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-6">
                <label
                  htmlFor="inquiry-notes"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#10222E]"
                >
                  Additional Information
                </label>
                <textarea
                  id="inquiry-notes"
                  rows={4}
                  value={form.additionalInfo}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      additionalInfo: e.target.value,
                    }))
                  }
                  placeholder="Share general procedure interests, companion count, or accessibility preferences..."
                  className="mt-2 w-full rounded-sm border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] focus:border-[#1F5E5B] focus:outline-none"
                />
              </div>

              <div className="mt-5">
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#4A5A65]">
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
                    I acknowledge the{' '}
                    <Link
                      to="/privacy"
                      className="font-medium text-[#1F5E5B] underline underline-offset-2"
                    >
                      Privacy Policy
                    </Link>{' '}
                    and consent to Care &amp; Back contacting me regarding this
                    coordination inquiry.
                  </span>
                </label>
              </div>

              {validationError ? (
                <div
                  role="alert"
                  className="mt-5 rounded-sm border border-[#9E3B33]/35 bg-[#9E3B33]/10 px-4 py-3 text-xs font-medium text-[#7D2922]"
                >
                  {validationError}
                </div>
              ) : null}

              {uiPreviewNotice ? (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-sm border border-[#1F5E5B]/35 bg-[#DCE7E4]/65 px-4 py-3.5 text-xs leading-relaxed text-[#10222E]"
                >
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      UI Preview Only — Backend Not Connected Yet
                    </p>
                    <p className="mt-1 text-[#4A5A65]">
                      Your form entries were validated in the browser, but no
                      data was saved or transmitted. Online inquiry submission
                      will activate once the Supabase inquiry workflow is
                      connected in the next development phase.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button type="submit" variant="primary" size="lg">
                  Submit Inquiry
                </Button>
                <p className="text-xs text-[#4A5A65]">
                  No personal details are stored in browser storage.
                </p>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
