import { Routes, Route, Navigate } from 'react-router-dom';
import { SignInPage } from './pages/auth/SignIn.js';
import { SignUpPage } from './pages/auth/SignUp.js';
import { AuthGuard } from './lib/AuthGuard.js';
import { OnboardingWizard } from './pages/onboarding/OnboardingWizard.js';
import { DiscoverPage } from './pages/discover/DiscoverPage.js';
import { GroupDetail } from './pages/groups/GroupDetail.js';
import { ProductDetail } from './pages/products/ProductDetail.js';
import { ProfilePage } from './pages/me/ProfilePage.js';
import { LandingPage } from './pages/LandingPage.js';

export function AppRoutes() {
  return (
    <Routes>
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
  );
}
