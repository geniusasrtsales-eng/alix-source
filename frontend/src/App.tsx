import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './stores/authStore.js';
import { Navigation } from './components/Navigation.js';
import { CallModal } from './components/CallModal.js';
import { CreatePostModal } from './components/CreatePostModal.js';

// Pages
import { LandingPage } from './pages/LandingPage.js';
import { LoginPage } from './pages/LoginPage.js';
import { RegisterPage } from './pages/RegisterPage.js';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.js';
import { HomePage } from './pages/HomePage.js';
import { SearchPage } from './pages/SearchPage.js';
import { ExplorePage } from './pages/ExplorePage.js';
import { ReelsPage } from './pages/ReelsPage.js';
import { MessagesPage } from './pages/MessagesPage.js';
import { NotificationsPage } from './pages/NotificationsPage.js';
import { ProfilePage } from './pages/ProfilePage.js';
import { FollowersPage } from './pages/FollowersPage.js';
import { FollowingPage } from './pages/FollowingPage.js';
import { SavedPostsPage } from './pages/SavedPostsPage.js';
import { EditProfilePage } from './pages/EditProfilePage.js';
import { AccountSettingsPage } from './pages/AccountSettingsPage.js';
import { PrivacySettingsPage } from './pages/PrivacySettingsPage.js';
import { ThemeSettingsPage } from './pages/ThemeSettingsPage.js';
import { AdminDashboardPage } from './pages/AdminDashboardPage.js';
import { ModerationDashboardPage } from './pages/ModerationDashboardPage.js';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage.js';
import { TermsPage } from './pages/TermsPage.js';
import { CommunityGuidelinesPage } from './pages/CommunityGuidelinesPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';

export const App: React.FC = () => {
  const { user, isLoading, initAuth } = useAuthStore();
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Auth pages (no nav shell) - also redirect unauthenticated users away from app routes
  const authOnlyPaths = ['/welcome', '/login', '/register', '/forgot-password', '/reset-password'];
  const isAuthOrLanding = authOnlyPaths.includes(location.pathname);
  // A specific conversation is a full-screen surface (WhatsApp-style): hide the
  // sidebar and bottom navigation while it is open.
  const isChatThread = /^\/messages\/[^/]+\/?$/.test(location.pathname);
  // Keyed by top-level section so moving between sections plays a slide-in
  // transition, while sub-routes (e.g. a chat thread) keep their mounted state.
  const pageSection = '/' + (location.pathname.split('/')[1] || '');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-alix-grey dark:bg-alix-navy flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-3 border-alix-emerald border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold uppercase tracking-wider text-alix-emerald">Loading ALIX...</span>
      </div>
    );
  }

  // If not logged in and trying to access app routes → redirect to landing
  if (!user && !isAuthOrLanding) {
    return (
      <div className="min-h-screen bg-alix-grey dark:bg-alix-navy text-slate-900 dark:text-white">
        <Routes>
          <Route path="/legal/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/legal/terms" element={<TermsPage />} />
          <Route path="/legal/guidelines" element={<CommunityGuidelinesPage />} />
          <Route path="*" element={<Navigate to="/welcome" replace />} />
        </Routes>
      </div>
    );
  }

  // If logged in and visiting auth pages → redirect to home
  if (user && isAuthOrLanding) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-alix-grey dark:bg-alix-navy text-slate-900 dark:text-white selection:bg-alix-emerald selection:text-alix-navy transition-colors">
      {/* Global Call Overlay (Active calls stay connected across route navigation) */}
      <CallModal />

      {/* Global Create Post Modal */}
      {isCreatePostOpen && (
        <CreatePostModal
          onClose={() => setIsCreatePostOpen(false)}
          onPostCreated={() => {
            setIsCreatePostOpen(false);
            window.location.reload();
          }}
        />
      )}

      {/* Auth/Landing Shell (no sidebar navigation) */}
      {isAuthOrLanding ? (
        <Routes>
          <Route path="/welcome" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="*" element={<Navigate to="/welcome" replace />} />
        </Routes>
      ) : (
        /* Authenticated App Shell */
        <div className="min-h-screen">
          {/* The open conversation owns the whole screen: no app chrome. */}
          {!isChatThread && <Navigation onCreatePostClick={() => setIsCreatePostOpen(true)} />}
          <main
            className={
              isChatThread
                ? 'min-h-screen'
                : 'md:pl-64 lg:pl-72 pt-14 md:pt-0 pb-16 md:pb-0 min-h-screen'
            }
          >
            <div key={pageSection} className="page-slide-in">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/reels" element={<ReelsPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/messages/:conversationId" element={<MessagesPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile/:username" element={<ProfilePage />} />
              <Route path="/profile/:username/followers" element={<FollowersPage />} />
              <Route path="/profile/:username/following" element={<FollowingPage />} />
              <Route path="/saved" element={<SavedPostsPage />} />
              <Route path="/settings/profile" element={<EditProfilePage />} />
              <Route path="/settings/account" element={<AccountSettingsPage />} />
              <Route path="/settings/privacy" element={<PrivacySettingsPage />} />
              <Route path="/settings/theme" element={<ThemeSettingsPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/moderation" element={<ModerationDashboardPage />} />
              <Route path="/legal/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/legal/terms" element={<TermsPage />} />
              <Route path="/legal/guidelines" element={<CommunityGuidelinesPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </div>
          </main>
        </div>
      )}
    </div>
  );
};
