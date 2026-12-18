import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { LandingPage } from '@/features/public-website/pages/LandingPage';

const FutureRoutePage = lazy(() =>
  import('@/features/public-website/pages/FutureRoutePage').then((m) => ({
    default: m.FutureRoutePage,
  })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-[#4A5A65]">
      Loading...
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/doctors"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FutureRoutePage
                eyebrow="Scheduled Future Route"
                title="Verified Doctors Directory"
                description="The searchable Delhi NCR specialist directory will list doctors only after credential review and agency approval."
                phaseNote="Phase 1 currently presents the public landing page and inquiry overview. Provider onboarding and verified public listings will launch in an upcoming development phase."
              />
            </Suspense>
          }
        />
        <Route
          path="/hospitals"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FutureRoutePage
                eyebrow="Scheduled Future Route"
                title="Hospitals & Clinics Directory"
                description="Explore approved multidisciplinary hospitals, dental clinics, and diagnostic centers in Delhi NCR once provider verification goes live."
                phaseNote="To protect quality and transparency, hospitals and clinics appear publicly only after Care & Back admin review."
              />
            </Suspense>
          }
        />
        <Route
          path="/sign-in"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FutureRoutePage
                eyebrow="Authentication Coming Soon"
                title="Client, Provider & Agency Portal"
                description="Role-based sign-in for patients, approved service providers, and Care & Back concierges will connect to Supabase Auth in the next phase."
                phaseNote="No authentication or account database is connected yet in this landing page release."
              />
            </Suspense>
          }
        />
        <Route
          path="/privacy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FutureRoutePage
                eyebrow="Legal Placeholder"
                title="Privacy Policy"
                description="Care & Back is committed to protecting client inquiry details and handling health-related travel information with care."
                phaseNote="Full legal privacy terms and HIPAA-aligned consent disclosures will be published prior to activating online inquiry storage and document uploads."
              />
            </Suspense>
          }
        />
        <Route
          path="/terms"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FutureRoutePage
                eyebrow="Legal Placeholder"
                title="Terms and Conditions"
                description="Care & Back provides non-clinical medical travel concierge and coordination services."
                phaseNote="Complete service terms—covering itemized agency fee approvals, third-party clinical billing boundaries, and provider confirmation terms—will be finalized prior to platform launch."
              />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
