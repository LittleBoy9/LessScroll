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
  lilacSoft: '#2A2440',
  danger: '#FF9C8F',

  // Category tints (goal tiles, permission and swap icons)
  peach: '#FFB37F',
  butter: '#FFD27A',
  butterSoft: '#3A3018',
  rose: '#FF9FB2',
  roseSoft: '#3A1F27',
  sky: '#8FD3FF',
  skySoft: '#16303D',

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

/**
 * Font family names. Each weight is its own family because Android does not
 * pick a weight from `fontWeight` for custom fonts. Loaded in `src/theme/fonts.ts`.
 */
export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_700Bold',
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemibold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  reading: 'Literata_400Regular',
  readingMedium: 'Literata_500Medium',
  readingItalic: 'Literata_400Regular_Italic',
} as const;

export const typography = {
  /** Big moments: "That's 15. Nice stop." */
  display: { fontFamily: fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: -1.3 },
  /** Screen titles. */
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },
  /** Section and sheet headings. */
  heading: { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 27, letterSpacing: -0.2 },
  /** Numbers inside stat cards. */
  stat: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.bodySemibold, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.bodySemibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17 },
  overline: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  button: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 20 },
  /** Book text on paper surfaces. */
  reading: { fontFamily: fonts.reading, fontSize: 19, lineHeight: 32 },
  readingTitle: { fontFamily: fonts.readingMedium, fontSize: 18, lineHeight: 24 },
} as const;

export type ColorToken = keyof typeof colors;
export type TypographyVariant = keyof typeof typography;
