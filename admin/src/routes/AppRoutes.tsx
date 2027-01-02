import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminProtectedRoute } from '@/components/AdminProtectedRoute';

const AdminLoginPage = lazy(() =>
  import('@/pages/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const AdminPortalLayout = lazy(() =>
  import('@/layouts/AdminPortalLayout').then((m) => ({
    default: m.AdminPortalLayout,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const ClientsPage = lazy(() =>
  import('@/pages/ClientsPage').then((m) => ({ default: m.ClientsPage })),
);
const CasesPage = lazy(() =>
  import('@/pages/CasesPage').then((m) => ({ default: m.CasesPage })),
);
const ProvidersPage = lazy(() =>
  import('@/pages/ProvidersPage').then((m) => ({ default: m.ProvidersPage })),
);
const ProviderApplicationsPage = lazy(() =>
  import('@/pages/ProviderApplicationsPage').then((m) => ({
    default: m.ProviderApplicationsPage,
  })),
);
const ConciergeTeamPage = lazy(() =>
  import('@/pages/ConciergeTeamPage').then((m) => ({
    default: m.ConciergeTeamPage,
  })),
);
const ServicesPage = lazy(() =>
  import('@/pages/ServicesPage').then((m) => ({ default: m.ServicesPage })),
);
const PackagesPage = lazy(() =>
  import('@/pages/PackagesPage').then((m) => ({ default: m.PackagesPage })),
);
const QuotesPage = lazy(() =>
  import('@/pages/QuotesPage').then((m) => ({ default: m.QuotesPage })),
);
const BookingsPage = lazy(() =>
  import('@/pages/BookingsPage').then((m) => ({ default: m.BookingsPage })),
);
const PaymentsPage = lazy(() =>
  import('@/pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })),
);
const SupportInboxPage = lazy(() =>
  import('@/pages/SupportInboxPage').then((m) => ({
    default: m.SupportInboxPage,
  })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 text-sm text-[#5B6469] dark:bg-[#0B151D] dark:text-[#A9B7C2]">
      Loading…
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<AdminLoginPage />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route
          element={
            <AdminProtectedRoute>
              <AdminPortalLayout />
            </AdminProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<AdminDashboardPage />} />
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/cases" element={<CasesPage />} />
          <Route path="/providers" element={<ProvidersPage />} />
          <Route
            path="/providers/applications"
            element={<ProviderApplicationsPage />}
          />
          <Route path="/team" element={<ConciergeTeamPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/packages" element={<PackagesPage />} />
          <Route path="/quotes" element={<QuotesPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          {import.meta.env.DEV && <Route path="/payments/stripe" element={<PaymentsPage />} />}
          <Route path="/support" element={<SupportInboxPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
