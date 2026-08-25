import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AnimatePresence } from 'motion/react';
import { NotFound } from './pages/errors/NotFound.js';
import { ServerError } from './pages/errors/ServerError.js';
import { SignInPage } from './pages/auth/SignIn.js';
import { SignUpPage } from './pages/auth/SignUp.js';
import { AuthGuard } from './lib/AuthGuard.js';
import { OnboardingWizard } from './pages/onboarding/OnboardingWizard.js';
import { DiscoverPage } from './pages/discover/DiscoverPage.js';
import { GroupDetail } from './pages/groups/GroupDetail.js';

// W13-5: Code-Splitting — schwere Routes erst bei Bedarf laden.
// Recharts (~58 KB gz) nur für ADMIN/MUNICIPAL geladen.
// dnd-kit (~30 KB gz) nur für Producer-Kanban geladen.
const ProducerOrdersKanbanPage = lazy(() =>
  import('./pages/orders/producer/ProducerOrdersKanbanPage.js').then((m) => ({
    default: m.ProducerOrdersKanbanPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import('./pages/admin/Analytics.js').then((m) => ({ default: m.AnalyticsPage })),
);
const MunicipalDashboard = lazy(() =>
  import('./pages/municipal/MunicipalDashboard.js').then((m) => ({ default: m.MunicipalDashboard })),
);

/** Suspense-Wrapper für lazy Routes mit Loading-Skeleton-Fallback. */
function withSuspense(LazyComponent: React.LazyExoticComponent<React.ComponentType<unknown>>) {
  return function SuspenseWrapper(props: object) {
    return (
      <Suspense
        fallback={
          <div className="container py-8 text-center text-muted-foreground" data-testid="route-loading">
            <span className="material-symbols-outlined text-4xl animate-pulse">hourglass_empty</span>
            <p className="mt-2 text-sm">Lädt…</p>
          </div>
        }
      >
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}

const LazyKanban = withSuspense(ProducerOrdersKanbanPage);
const LazyAnalytics = withSuspense(AnalyticsPage);
const LazyMunicipal = withSuspense(MunicipalDashboard);
import { ProductDetail } from './pages/products/ProductDetail.js';
import { ProfilePage } from './pages/me/ProfilePage.js';
import { LandingPage } from './pages/LandingPage.js';
import { PageTransition } from './components/PageTransition.js';
import { CartPage } from './pages/cart/CartPage.js';
import { CheckoutPage } from './pages/checkout/CheckoutPage.js';
import { OrdersListPage } from './pages/orders/OrdersListPage.js';
import { OrderDetailPage } from './pages/orders/OrderDetailPage.js';
import { GroupDashboard } from './pages/groups/producer/GroupDashboard.js';
import { GroupProducts } from './pages/groups/producer/GroupProducts.js';
import { GroupMembers } from './pages/groups/producer/GroupMembers.js';
import { GroupSettings } from './pages/groups/producer/GroupSettings.js';
import { GroupPickupLocations } from './pages/groups/producer/GroupPickupLocations.js';
import { SearchPage } from './pages/search/SearchPage.js';
import { FavoritesPage } from './pages/favorites/FavoritesPage.js';
import { MessagesPage } from './pages/messages/MessagesPage.js';
import { AdminDashboard } from './pages/admin/AdminDashboard.js';
import { UserManagement } from './pages/admin/UserManagement.js';
import { EdgeNodesPage } from './pages/admin/EdgeNodes.js';
import { AuditLogPage } from './pages/admin/AuditLog.js';
import { ProducerVerification } from './pages/admin/ProducerVerification.js';
import { ProductModeration } from './pages/admin/ProductModeration.js';
import { PickupLocationModeration } from './pages/admin/PickupLocationModeration.js';
import { AdminGuard } from './lib/AdminGuard.js';
import { LegalPage } from './pages/legal/LegalPage.js';
import { AboutPage } from './pages/public/About.js';
import { CareersPage } from './pages/public/Careers.js';
import { PressPage } from './pages/public/Press.js';
import { CommunityPage } from './pages/public/Community.js';
import { StatusPage } from './pages/public/Status.js';
import { HelpOfflinePage } from './pages/public/HelpOffline.js';
import { BlogPage, BlogPostPage } from './pages/public/Blog.js';
import { BetaSignupsPage } from './pages/admin/BetaSignups.js';
import { PlatformSettingsPage } from './pages/admin/PlatformSettings.js';
import { MediaLibraryPage } from './pages/admin/MediaLibrary.js';
import { PublicRegionsPage } from './pages/dorflife/PublicRegionsPage.js';
import { RoleGuard } from './lib/RoleGuard.js';

function BlogPostRoute() {
  const { slug } = useParams<{ slug: string }>();
  return <BlogPostPage slug={slug ?? ''} />;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <PageTransition routeKey={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route
            path="/onboarding"
            element={
              <AuthGuard>
                <OnboardingWizard />
              </AuthGuard>
            }
          />
          <Route
            path="/discover"
            element={
              <AuthGuard requireOnboarded>
                <DiscoverPage />
              </AuthGuard>
            }
          />
          <Route
            path="/search"
            element={
              <AuthGuard>
                <SearchPage />
              </AuthGuard>
            }
          />
          <Route
            path="/favorites"
            element={
              <AuthGuard>
                <FavoritesPage />
              </AuthGuard>
            }
          />
          <Route
            path="/messages"
            element={
              <AuthGuard>
                <MessagesPage />
              </AuthGuard>
            }
          />
          <Route
            path="/messages/:threadId"
            element={
              <AuthGuard>
                <MessagesPage />
              </AuthGuard>
            }
          />
          <Route
            path="/groups/:id"
            element={
              <AuthGuard>
                <GroupDetail />
              </AuthGuard>
            }
          />
          <Route
            path="/products/:id"
            element={
              <AuthGuard>
                <ProductDetail />
              </AuthGuard>
            }
          />
          <Route
            path="/me"
            element={
              <AuthGuard>
                <ProfilePage />
              </AuthGuard>
            }
          />
          {/* Welle 12 #W12-3 Fix: /profile redirected zu /me (war: catch-all → /) */}
          <Route path="/profile" element={<Navigate to="/me" replace />} />
          <Route
            path="/cart"
            element={
              <AuthGuard>
                <CartPage />
              </AuthGuard>
            }
          />
          <Route
            path="/checkout"
            element={
              <AuthGuard>
                <CheckoutPage />
              </AuthGuard>
            }
          />
          <Route
            path="/orders"
            element={
              <AuthGuard>
                <OrdersListPage />
              </AuthGuard>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <AuthGuard>
                <OrderDetailPage />
              </AuthGuard>
            }
          />
          <Route
            path="/groups/:groupId/orders"
            element={
              <AuthGuard>
                <LazyKanban />
              </AuthGuard>
            }
          />
          <Route
            path="/groups/:groupId/dashboard"
            element={
              <AuthGuard>
                <GroupDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/groups/:groupId/products"
            element={
              <AuthGuard>
                <GroupProducts />
              </AuthGuard>
            }
          />
          <Route
            path="/groups/:groupId/members"
            element={
              <AuthGuard>
                <GroupMembers />
              </AuthGuard>
            }
          />
          <Route
            path="/groups/:groupId/settings"
            element={
              <AuthGuard>
                <GroupSettings />
              </AuthGuard>
            }
          />
          <Route
            path="/groups/:groupId/pickup-locations"
            element={
              <AuthGuard>
                <GroupPickupLocations />
              </AuthGuard>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminGuard>
                <AdminDashboard />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminGuard>
                <UserManagement />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/edge-nodes"
            element={
              <AdminGuard>
                <EdgeNodesPage />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/audit-log"
            element={
              <AdminGuard>
                <AuditLogPage />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <AdminGuard>
                <LazyAnalytics />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/verifications"
            element={
              <AdminGuard>
                <ProducerVerification />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/products"
            element={
              <AdminGuard>
                <ProductModeration />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/pickup-locations"
            element={
              <AdminGuard>
                <PickupLocationModeration />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/beta-signups"
            element={
              <AdminGuard>
                <BetaSignupsPage />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <AdminGuard>
                <PlatformSettingsPage />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/media"
            element={
              <AdminGuard>
                <MediaLibraryPage />
              </AdminGuard>
            }
          />
          <Route
            path="/municipal"
            element={
              <RoleGuard roles={['MUNICIPAL', 'ADMIN']}>
                <LazyMunicipal />
              </RoleGuard>
            }
          />
          <Route path="/imprint" element={<LegalPage doc="imprint" />} />
          <Route path="/terms" element={<LegalPage doc="terms" />} />
          <Route path="/privacy" element={<LegalPage doc="privacy" />} />
          <Route path="/cookies" element={<LegalPage doc="cookies" />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/press" element={<PressPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/help/offline" element={<HelpOfflinePage />} />
          <Route path="/dorflife/regions" element={<PublicRegionsPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostRoute />} />
          {/* W13-1: Dedizierte 500-Page für manuelle Tests */}
          <Route path="/500" element={<ServerError />} />
          {/* W13-1: 404-Catch-all statt Redirect zur Startseite */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransition>
    </AnimatePresence>
  );
}

export function AppRoutes() {
  return <AnimatedRoutes />;
}
