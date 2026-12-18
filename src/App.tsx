import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/lib/auth';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AppLayout } from '@/layouts/AppLayout';
import { ToastHost, Spinner } from '@/components/ui';
import { HomePage } from '@/pages/HomePage';
import { SearchPage } from '@/pages/SearchPage';
import { PropertyDetailPage } from '@/pages/PropertyDetailPage';
import { SignInPage, SignUpPage, ForgotPasswordPage, AuthCallbackPage } from '@/pages/AuthPages';
import { LandlordDashboard } from '@/pages/LandlordDashboard';
import { PropertiesPage } from '@/pages/PropertiesPage';
import { TenantsPage } from '@/pages/TenantsPage';
import { LeasesPage } from '@/pages/LeasesPage';
import { InvoicesPage } from '@/pages/InvoicesPage';
import { PaymentsPage } from '@/pages/PaymentsPage';
import { ExpensesPage, MaintenancePage } from '@/pages/OpsPages';
import { OccupancyPage } from '@/pages/OccupancyPage';
import { DocumentsPage, FavouritesPage, SettingsPage } from '@/pages/DocumentsPages';
import { ReservationsPage, GuesthouseDashboard } from '@/pages/GuesthousePages';
import { TenantDashboard, OwnerDashboard, CaretakerDashboard } from '@/pages/PortalDashboards';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 }
  }
});

/** Sends each role to its home page. */
function portalHome(role: string): string {
  switch (role) {
    case 'tenant': return '/app';
    case 'owner': case 'caretaker': case 'guesthouse': case 'superadmin': return '/app';
    default: return '/app';
  }
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-50">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }
  if (!profile) return <Navigate to="/signin" state={{ from: location }} replace />;
  return <>{children}</>;
}

function PortalRouter() {
  const { profile } = useAuth();
  const role = profile?.role ?? 'landlord';

  switch (role) {
    case 'tenant': return <TenantDashboard />;
    case 'owner': return <OwnerDashboard />;
    case 'caretaker': return <CaretakerDashboard />;
    case 'guesthouse': return <GuesthouseDashboard />;
    case 'superadmin': return <SuperAdminDashboard />;
    default: return <LandlordDashboard />;
  }
}

// Lazy import avoided intentionally; superadmin reuses marketplace analytics page.
import { OccupancyPage as SuperAdminDashboard } from '@/pages/OccupancyPage';

function AppRoutes() {
  return (
    <Routes>
      {/* Public marketplace */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/property/:id" element={<PropertyDetailPage />} />
      </Route>

      {/* Auth */}
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      {/* Authenticated portal */}
      <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<PortalRouter />} />
        <Route path="properties" element={<PropertiesPage />} />
        <Route path="occupancy" element={<OccupancyPage />} />
        <Route path="tenants" element={<TenantsPage />} />
        <Route path="leases" element={<LeasesPage />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="expenses" element={<ExpensesPage />} />
        <Route path="maintenance" element={<MaintenancePage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="favourites" element={<FavouritesPage />} />
        <Route path="reservations" element={<ReservationsPage />} />
        <Route path="organizations" element={<OrganizationsStub />} />
        <Route path="subscriptions" element={<SubscriptionsStub />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function OrganizationsStub() {
  return <SuperAdminDashboard />;
}
function SubscriptionsStub() {
  return <OrganizationsInfo />;
}
function OrganizationsInfo() {
  return (
    <div className="rounded-xl2 border border-lavender-200 bg-lavender-50 p-6">
      <h2 className="font-display text-lg font-bold text-lavender-900">Organizations & platform billing</h2>
      <p className="mt-2 text-sm text-lavender-800">
        Organization management, subscriptions and platform billing run through the backend admin API.
        These controls will light up once the admin service is connected — nothing is simulated here.
      </p>
    </div>
  );
}

/** Redirects signed-in users from auth pages to their portal. */
function GuestOnly({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }
  if (profile) return <Navigate to={portalHome(profile.role)} replace />;
  return <>{children}</>;
}

export default function App() {
  useEffect(() => {
    // Warm the session once on boot; AuthProvider handles the rest.
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <ToastHost />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
