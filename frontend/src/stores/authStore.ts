import { create } from 'zustand';
import type { UserProfile } from '@alix/shared';
import { api } from '../services/api.js';

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  theme: 'light' | 'dark';
  isLoading: boolean;
  initAuth: () => Promise<void>;
  login: (credentials: any) => Promise<void>;
  register: (payload: any) => Promise<void>;
  logout: () => Promise<void>;
  setTheme: (theme: 'light' | 'dark') => void;
  updateUser: (updates: Partial<UserProfile>) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('alix_token'),
  theme: (localStorage.getItem('alix_theme') as 'light' | 'dark') || 'dark',
  isLoading: true,

  initAuth: async () => {
    const token = localStorage.getItem('alix_token');
    const storedTheme = (localStorage.getItem('alix_theme') as 'light' | 'dark') || 'dark';

    // Apply theme to document
    if (storedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    if (!token) {
      set({ isLoading: false });
      return;
    }

    try {
      const data = await api.getMe();
      if (data && data.user) {
        set({ user: data.user, isLoading: false });
        if (data.settings?.theme && (data.settings.theme === 'light' || data.settings.theme === 'dark')) {
          get().setTheme(data.settings.theme);
        }
      } else {
        localStorage.removeItem('alix_token');
        set({ user: null, token: null, isLoading: false });
      }
    } catch {
      localStorage.removeItem('alix_token');
      set({ user: null, token: null, isLoading: false });
    }
  },

  login: async (credentials) => {
    const res = await api.login(credentials);
    localStorage.setItem('alix_token', res.token);
    set({ token: res.token, user: res.user as any });
  },

  register: async (payload) => {
    const res = await api.register(payload);
    localStorage.setItem('alix_token', res.token);
    set({ token: res.token, user: res.user as any });
  },

  logout: async () => {
    try {
      await api.logout();
    } catch {}
    localStorage.removeItem('alix_token');
    set({ user: null, token: null });
  },

  setTheme: (newTheme: 'light' | 'dark') => {
    localStorage.setItem('alix_theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    set({ theme: newTheme });
  },

  updateUser: (updates) => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, ...updates } });
    }
  },
}));
