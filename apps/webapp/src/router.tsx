import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { SignInPage } from './pages/auth/SignIn.js';
import { SignUpPage } from './pages/auth/SignUp.js';
import { AuthGuard } from './lib/AuthGuard.js';
import { OnboardingWizard } from './pages/onboarding/OnboardingWizard.js';
import { DiscoverPage } from './pages/discover/DiscoverPage.js';
import { GroupDetail } from './pages/groups/GroupDetail.js';
import { ProductDetail } from './pages/products/ProductDetail.js';
import { ProfilePage } from './pages/me/ProfilePage.js';
import { LandingPage } from './pages/LandingPage.js';
import { PageTransition } from './components/PageTransition.js';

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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PageTransition>
    </AnimatePresence>
  );
}

export function AppRoutes() {
  return <AnimatedRoutes />;
}
