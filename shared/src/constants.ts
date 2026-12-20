/**
 * ALIX Brand & System Constants
 * Electric Nature Design Direction
 */

export const BRAND_COLORS = {
  deepNavy: '#101B35',   // Primary dark background
  electricBlue: '#2563EB', // Primary interactive colour
  emerald: '#16C784',    // Primary brand accent
  mint: '#48E0B0',       // Secondary accent
  white: '#FFFFFF',      // Light surfaces
  softGrey: '#F3F5F7',   // Secondary backgrounds
  darkSurface: '#162344',// Elevated dark surface
  darkBorder: '#1F2E54', // Dark mode borders/dividers
  lightBorder: '#E2E8F0',// Light mode borders
} as const;

export const LIMITS = {
  maxPostMediaCount: 10,
  maxImageSizeMB: 15,
  maxVideoSizeMB: 100,
  maxAttachmentSizeMB: 25,
  storyDurationHours: 24,
  maxBioLength: 300,
  maxCaptionLength: 2200,
  defaultPageLimit: 20,
  maxPageLimit: 50,
} as const;

export const ROUTES = {
  home: '/',
  explore: '/explore',
  search: '/search',
  reels: '/reels',
  messages: '/messages',
  notifications: '/notifications',
  create: '/create',
  createStory: '/create/story',
  saved: '/saved',
  settings: '/settings/account',
  profileSettings: '/settings/profile',
  privacySettings: '/settings/privacy',
  themeSettings: '/settings/theme',
  admin: '/admin',
  moderation: '/moderation',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  terms: '/legal/terms',
  privacy: '/legal/privacy',
  guidelines: '/legal/guidelines',
} as const;
