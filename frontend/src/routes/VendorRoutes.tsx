import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';

const VendorWorkspace = lazy(() => import('@/features/providers/VendorWorkspace'));

export function AppRoutes() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#10222E] dark:bg-[#0B151D] dark:text-[#F4EFE6]">
      <Routes>
        <Route path="/sign-in" element={<LoginPage />} />
        <Route path="/portal/provider/*" element={
          <ProtectedRoute allowedRoles={['provider']}>
            <Suspense fallback={<p role="status" className="p-8">Loading vendor portal…</p>}>
              <VendorWorkspace />
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="*" element={<Navigate to="/portal/provider" replace />} />
      </Routes>
    </div>
  );
}
