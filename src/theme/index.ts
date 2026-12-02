/**
 * LessScroll design tokens.
 * Source of truth: the "Style guide" board in the LessScroll design canvas.
 * The app is dark-first; Paper/Ink are used only for reading surfaces.
 */

export const colors = {
  // Grounds and surfaces
  night: '#14111B',
  dusk: '#1E1A27',
  duskRaised: '#282333',
  navBar: '#1A1622',
  line: '#2B2535',
  lineStrong: '#3E374C',

  // Text on dark
  text: '#F3EFF7',
  textSecondary: '#B9B1C6',
  textMuted: '#9D94AD',

  // Accents
  ember: '#FF8A3D', // primary actions only
  onEmber: '#1A0F07',
  emberSoft: '#3A2418',
  mint: '#5FD4A0', // progress / "going well"
  mintText: '#7FE3B4',
  mintSoft: '#173126',
  lilac: '#B5A8FF', // insights
  danger: '#FF9C8F',

  // Reading surfaces
  paper: '#F4ECDF',
  paperDeep: '#E9DECB',
  ink: '#2B2230',
  inkMuted: '#6B5E57',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 28,
  pill: 999,
} as const;

/** Minimum touch target, per the style guide. */
export const minTouch = 44;
