import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { CreatePage } from './pages/CreatePage.js';
import { api } from './services/api.js';
import { useAuthStore } from './stores/authStore.js';
import './index.css';

api.enableLegacyMode();

function redirect(path: string) {
  window.location.replace(path);
}

function HomeRedirect() {
  useEffect(() => {
    redirect('/');
  }, []);
  return null;
}

const CreateStudioShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/auth/session', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Session unavailable');
        return response.json();
      })
      .then((data) => {
        if (cancelled) return;
        const sessionUser = data?.user;
        if (!sessionUser) {
          redirect('/login');
          return;
        }

        const prefersDark = document.documentElement.classList.contains('dark');
        useAuthStore.setState({
          user: {
            ...sessionUser,
            full_name: sessionUser.full_name ?? sessionUser.fullName ?? '',
            avatar_url: sessionUser.avatar_url ?? sessionUser.avatarUrl ?? null,
          } as any,
          token: null,
          isLoading: false,
          theme: prefersDark ? 'dark' : 'light',
        });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) redirect('/login');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-alix-emerald" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-alix-grey dark:bg-alix-navy">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-alix-emerald transition-colors"
        >
          ← Back to ALIX
        </a>
      </div>
      {children}
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route
          path="/create"
          element={
            <CreateStudioShell>
              <CreatePage />
            </CreateStudioShell>
          }
        />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
