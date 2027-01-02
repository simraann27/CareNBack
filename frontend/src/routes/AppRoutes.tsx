import { lazy, Suspense, useEffect } from 'react';
import { combinedReview, vendorOrigin } from '@/lib/portalSites';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { InquiryContactSection } from '@/features/public-website/sections/InquiryContactSection';
import { LandingPage } from '@/features/public-website/pages/LandingPage';
import { HospitalDirectory } from '@/features/public-website/sections/HospitalDirectory';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';

const AuthCallbackPage = lazy(() => import('@/features/auth/pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const PortalHomeRedirect = lazy(() => import('@/features/auth/pages/PortalPages').then((m) => ({ default: m.PortalHomeRedirect })));
const ReviewVendorRoutes = import.meta.env.DEV && import.meta.env.MODE === 'review'
  ? lazy(() => import('./VendorRoutes').then(m => ({ default: m.AppRoutes }))) : null;
const DirectoryPage = lazy(() => import('@/features/directory/DirectoryPage'));
const UnassignedRolePage = lazy(() => import('@/features/auth/pages/PortalPages').then((m) => ({ default: m.UnassignedRolePage })));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })));

const ClientPortalLayout = lazy(() => import('@/features/clients/layouts/ClientPortalLayout').then((m) => ({ default: m.ClientPortalLayout })));
const ClientDashboardPage = lazy(() => import('@/features/clients/pages/ClientDashboardPage').then((m) => ({ default: m.ClientDashboardPage })));
const ClientJourneyPage = lazy(() => import('@/features/clients/pages/ClientJourneyPage').then((m) => ({ default: m.ClientJourneyPage })));
const ClientServicesPage = lazy(() => import('@/features/clients/pages/ClientServicesPage').then((m) => ({ default: m.ClientServicesPage })));
const ClientBookingsPage = lazy(() => import('@/features/clients/pages/ClientBookingsPage').then((m) => ({ default: m.ClientBookingsPage })));
const ClientDocumentsPage = lazy(() => import('@/features/clients/pages/ClientDocumentsPage').then((m) => ({ default: m.ClientDocumentsPage })));
const ClientPaymentsPage = lazy(() => import('@/features/clients/pages/ClientPaymentsPage').then((m) => ({ default: m.ClientPaymentsPage })));
const ClientProfilePage = lazy(() => import('@/features/clients/pages/ClientProfilePage').then((m) => ({ default: m.ClientProfilePage })));
const ClientSupportPage = lazy(() => import('@/features/clients/pages/ClientSupportPage').then((m) => ({ default: m.ClientSupportPage })));

const InformationPage = lazy(() =>
  import('@/features/public-website/pages/InformationPage').then((m) => ({
    default: m.InformationPage,
  })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
      Loading...
    </div>
  );
}

function VendorRedirect() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (!vendorOrigin || vendorOrigin === location.origin) return;
    const target = new URL(vendorOrigin);
    target.pathname = pathname;
    const params = new URLSearchParams(search);
    for (const key of ['page', 'ticket']) {
      const value = params.get(key);
      if (value) target.searchParams.set(key, value);
    }
    location.replace(target.href);
  }, [pathname, search]);
  return <p role="status" className="p-8">{vendorOrigin && vendorOrigin !== location.origin
    ? 'Opening the vendor portal…' : 'The vendor site is unavailable. Contact your coordinator.'}</p>;
}

export function AppRoutes() {
  const { pathname } = useLocation();
  if (combinedReview && ReviewVendorRoutes && pathname.startsWith('/portal/provider')) {
    return <Suspense fallback={<RouteFallback />}><ReviewVendorRoutes /></Suspense>;
  }
  const privateRoute = /^\/(portal|auth|sign-in|register|verify-email|forgot-password|reset-password)(\/|$)/.test(pathname);
  return (
    <>
    {privateRoute && <meta name="robots" content="noindex, nofollow, noarchive" />}
    <Routes>
      {/* Dedicated authenticated Client Portal layout (no public website header/footer) */}
      <Route
        path="/portal/client"
        element={
          <Suspense fallback={<RouteFallback />}>
            <ProtectedRoute allowedRoles={['client']}>
              <ClientPortalLayout />
            </ProtectedRoute>
          </Suspense>
        }
      >
        <Route index element={<ClientDashboardPage />} />
        <Route path="provider" element={<Navigate to="/portal/provider" replace />} />
        <Route path="inquiry" element={<InquiryContactSection preselectedService={null} preselectedPlan={null} />} />
        <Route path="journey" element={<ClientJourneyPage />} />
        <Route path="services" element={<ClientServicesPage />} />
        <Route path="bookings" element={<ClientBookingsPage />} />
        <Route path="documents" element={<ClientDocumentsPage />} />
        <Route path="payments" element={<ClientPaymentsPage />} />
        {import.meta.env.DEV && ['stripe', 'checkout', 'success', 'cancel'].map(path =>
          <Route key={path} path={'payments/' + path} element={<ClientPaymentsPage />} />)}
        <Route path="profile" element={<ClientProfilePage />} />
        <Route path="support" element={<ClientSupportPage />} />
        <Route path="*" element={<Navigate to="/portal/client" replace />} />
      </Route>

      <Route path="/portal/provider/*" element={<VendorRedirect />} />
      <Route element={<SiteLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/doctors"
          element={
            <Suspense fallback={<RouteFallback />}>
              <InformationPage
                specialist
                eyebrow="Specialist consultations"
                title="Find a specialist in Delhi NCR"
                description="Tell us which specialty you need and when you plan to visit. Our concierge can help you explore doctors and request an appointment."
                note="Include your preferred city, language and travel dates in your inquiry. The hospital will confirm the consultation fee and available times."
              />
            </Suspense>
          }
        />
        <Route path="/hospitals" element={<HospitalDirectory full />} />
        <Route element={<Suspense fallback={<RouteFallback />}><Outlet /></Suspense>}>
          <Route path="/directory/:id?" element={<DirectoryPage />} />
          <Route path="/sign-in" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/portal" element={<PortalHomeRedirect />} />

          <Route
            path="/portal/unassigned"
            element={<ProtectedRoute><UnassignedRolePage /></ProtectedRoute>}
          />
        </Route>
        <Route
          path="/privacy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <InformationPage
                eyebrow="Patient information"
                title="Your inquiry and privacy"
                description="Care & Back is committed to protecting client inquiry details and handling health-related travel information with care."
                note="When you submit an inquiry, we store your details so our team can contact you about care coordination. Please leave medical reports, passport numbers and payment details out of the inquiry form."
              />
            </Suspense>
          }
        />
        <Route
          path="/terms"
          element={
            <Suspense fallback={<RouteFallback />}>
              <InformationPage
                eyebrow="Patient information"
                title="Service terms"
                description="Care & Back provides non-clinical medical travel concierge and coordination services."
                note="Our coordination fee is separate from charges for treatment, accommodation and travel. Confirm prices, appointment dates and cancellation terms with each provider before booking."
              />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </>
  );
}
