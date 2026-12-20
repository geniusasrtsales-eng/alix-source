import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Search,
  Compass,
  Film,
  MessageCircle,
  Heart,
  PlusSquare,
  Bookmark,
  Settings,
  ShieldAlert,
  BarChart3,
  Moon,
  Sun,
  LogOut,
} from 'lucide-react';
import { Logo } from './Logo.js';
import { useAuthStore } from '../stores/authStore.js';
import { api } from '../services/api.js';

interface NavigationProps {
  onCreatePostClick?: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({ onCreatePostClick }) => {
  const { user, theme, setTheme, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    if (user) {
      api.getUnreadCount().then((res) => setUnreadNotifications(res.count)).catch(() => {});
    }
  }, [user, location.pathname]);

  const navItems = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Search', path: '/search', icon: Search },
    { label: 'Explore', path: '/explore', icon: Compass },
    { label: 'Reels', path: '/reels', icon: Film },
    { label: 'Messages', path: '/messages', icon: MessageCircle },
    {
      label: 'Notifications',
      path: '/notifications',
      icon: Heart,
      badge: unreadNotifications > 0 ? unreadNotifications : null,
    },
    {
      label: 'Create',
      path: '#create',
      icon: PlusSquare,
      onClick: onCreatePostClick,
    },
    {
      label: 'Profile',
      path: user ? `/profile/${user.username}` : '/login',
      icon: null,
      avatar: user?.avatar_url,
    },
  ];

  return (
    <>
      {/* ======================================================== */}
      {/* DESKTOP SIDEBAR NAVIGATION                               */}
      {/* ======================================================== */}
      <aside className="hidden md:flex flex-col fixed top-0 left-0 h-screen w-64 lg:w-72 bg-white dark:bg-alix-navy border-r border-alix-lightBorder dark:border-alix-darkBorder p-5 z-40 transition-colors">
        {/* Brand Logo */}
        <div className="mb-8 px-2 cursor-pointer" onClick={() => navigate('/')}>
          <Logo size={42} showText textClassName="text-2xl font-extrabold tracking-wider bg-gradient-to-r from-alix-blue via-alix-emerald to-alix-mint bg-clip-text text-transparent font-sans" />
        </div>

        {/* Primary Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar">
          {navItems.map((item) => {
            if (item.onClick) {
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className="w-full flex items-center gap-4 px-3.5 py-3 rounded-2xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-alix-darkHover font-medium transition-all group"
                >
                  <item.icon className="w-6 h-6 text-slate-600 dark:text-slate-300 group-hover:text-alix-emerald group-hover:scale-110 transition-transform" />
                  <span className="text-[15px]">{item.label}</span>
                </button>
              );
            }

            const IconComponent = item.icon;

            return (
              <NavLink
                key={item.label}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-3 rounded-2xl font-medium transition-all group ${
                    isActive
                      ? 'bg-slate-100 dark:bg-alix-darkHover text-alix-blue dark:text-alix-mint font-semibold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-alix-darkHover/60'
                  }`
                }
              >
                <div className="flex items-center gap-4">
                  {item.avatar ? (
                    <img
                      src={item.avatar}
                      alt={user?.username || 'Profile'}
                      className="w-6 h-6 rounded-full object-cover ring-2 ring-transparent group-hover:ring-alix-emerald transition-all"
                    />
                  ) : IconComponent ? (
                    <IconComponent className="w-6 h-6 group-hover:scale-110 transition-transform" />
                  ) : null}
                  <span className="text-[15px]">{item.label}</span>
                </div>

                {item.badge && (
                  <span className="bg-alix-emerald text-alix-navy text-xs font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

          <div className="pt-3 border-t border-alix-lightBorder dark:border-alix-darkBorder my-3 space-y-1">
            <NavLink
              to="/saved"
              className={({ isActive }) =>
                `flex items-center gap-4 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                  isActive ? 'text-alix-emerald' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <Bookmark className="w-5 h-5" />
              <span>Saved Posts</span>
            </NavLink>

            <NavLink
              to="/settings/account"
              className={({ isActive }) =>
                `flex items-center gap-4 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                  isActive ? 'text-alix-emerald' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </NavLink>

            {/* Admin and Moderation shortcuts */}
            {user && (user.role === 'admin' || user.role === 'moderator') && (
              <>
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `flex items-center gap-4 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                      isActive ? 'text-alix-blue' : 'text-slate-600 dark:text-slate-400 hover:text-alix-blue'
                    }`
                  }
                >
                  <BarChart3 className="w-5 h-5 text-alix-blue" />
                  <span>Admin Panel</span>
                </NavLink>

                <NavLink
                  to="/moderation"
                  className={({ isActive }) =>
                    `flex items-center gap-4 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                      isActive ? 'text-amber-500' : 'text-slate-600 dark:text-slate-400 hover:text-amber-500'
                    }`
                  }
                >
                  <ShieldAlert className="w-5 h-5 text-amber-500" />
                  <span>Moderation</span>
                </NavLink>
              </>
            )}
          </div>
        </nav>

        {/* Footer actions: Theme switcher & Logout */}
        <div className="pt-4 border-t border-alix-lightBorder dark:border-alix-darkBorder space-y-2">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-alix-darkHover transition-colors"
          >
            <div className="flex items-center gap-3">
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-500" />}
              <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
            </div>
            <span className="text-xs uppercase font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              {theme}
            </span>
          </button>

          {user && (
            <button
              onClick={() => logout().then(() => navigate('/login'))}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Log out</span>
            </button>
          )}
        </div>
      </aside>

      {/* ======================================================== */}
      {/* MOBILE TOP HEADER                                         */}
      {/* ======================================================== */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white/95 dark:bg-alix-navy/95 backdrop-blur-md border-b border-alix-lightBorder dark:border-alix-darkBorder px-4 flex items-center justify-between z-40">
        <div className="cursor-pointer" onClick={() => navigate('/')}>
          <Logo size={32} showText textClassName="text-xl font-extrabold tracking-wider bg-gradient-to-r from-alix-blue via-alix-emerald to-alix-mint bg-clip-text text-transparent font-sans" />
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-1.5 rounded-full text-slate-600 dark:text-slate-300"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-500" />}
          </button>

          <NavLink to="/notifications" className="relative p-1.5 text-slate-700 dark:text-slate-200">
            <Heart className="w-6 h-6" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-alix-emerald rounded-full ring-2 ring-white dark:ring-alix-navy" />
            )}
          </NavLink>

          <NavLink to="/messages" className="relative p-1.5 text-slate-700 dark:text-slate-200">
            <MessageCircle className="w-6 h-6" />
          </NavLink>
        </div>
      </header>

      {/* ======================================================== */}
      {/* MOBILE FIXED BOTTOM NAVIGATION BAR                        */}
      {/* ======================================================== */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white dark:bg-alix-navy border-t border-alix-lightBorder dark:border-alix-darkBorder px-3 flex items-center justify-around z-40">
        <NavLink
          to="/"
          className={({ isActive }) =>
            `p-2.5 rounded-xl transition-colors ${isActive ? 'text-alix-emerald' : 'text-slate-600 dark:text-slate-400'}`
          }
        >
          <Home className="w-6 h-6" />
        </NavLink>

        <NavLink
          to="/explore"
          className={({ isActive }) =>
            `p-2.5 rounded-xl transition-colors ${isActive ? 'text-alix-emerald' : 'text-slate-600 dark:text-slate-400'}`
          }
        >
          <Compass className="w-6 h-6" />
        </NavLink>

        <button
          onClick={onCreatePostClick || (() => navigate('/create'))}
          className="p-2.5 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white shadow-lg shadow-alix-emerald/20 active:scale-95 transition-transform"
        >
          <PlusSquare className="w-6 h-6" />
        </button>

        <NavLink
          to="/reels"
          className={({ isActive }) =>
            `p-2.5 rounded-xl transition-colors ${isActive ? 'text-alix-emerald' : 'text-slate-600 dark:text-slate-400'}`
          }
        >
          <Film className="w-6 h-6" />
        </NavLink>

        <NavLink
          to={user ? `/profile/${user.username}` : '/login'}
          className={({ isActive }) =>
            `p-1.5 rounded-full transition-all ${
              isActive ? 'ring-2 ring-alix-emerald' : 'ring-1 ring-transparent'
            }`
          }
        >
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt="Profile" className="w-7 h-7 rounded-full object-cover" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-slate-300 dark:bg-slate-700 flex items-center justify-center text-xs font-bold">
              {user?.username?.charAt(0).toUpperCase() || 'U'}
            </div>
          )}
        </NavLink>
      </nav>
    </>
  );
};
