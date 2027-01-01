import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { InquiryContactSection } from '@/features/public-website/sections/InquiryContactSection';
import { LandingPage } from '@/features/public-website/pages/LandingPage';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';

const AuthCallbackPage = lazy(() => import('@/features/auth/pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const PortalHomeRedirect = lazy(() => import('@/features/auth/pages/PortalPages').then((m) => ({ default: m.PortalHomeRedirect })));
const VendorWorkspace = lazy(() => import('@/features/providers/VendorWorkspace'));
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

const FutureRoutePage = lazy(() =>
  import('@/features/public-website/pages/FutureRoutePage').then((m) => ({
    default: m.FutureRoutePage,
  })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
      Loading...
    </div>
  );
}

export function AppRoutes() {
  return (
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
        <Route path="profile" element={<ClientProfilePage />} />
        <Route path="support" element={<ClientSupportPage />} />
        <Route path="*" element={<Navigate to="/portal/client" replace />} />
      </Route>

      <Route path="/portal/provider/*" element={
        <Suspense fallback={<RouteFallback />}>
          <ProtectedRoute allowedRoles={['provider']}><VendorWorkspace /></ProtectedRoute>
        </Suspense>
      } />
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
        <Route element={<Suspense fallback={<RouteFallback />}><Outlet /></Suspense>}>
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
