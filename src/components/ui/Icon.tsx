import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, type ColorToken } from '@/theme';

/** Stroke icons drawn on a 24×24 grid, matching the design canvas. */
const paths = {
  today: ['M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17', 'M12 3.5v8.5h8.5'],
  instead: [
    'M12 21v-9',
    'M12 12c0-4.5 3-7.5 8-7.5 0 5-3 7.5-8 7.5z',
    'M12 15c0-3.5-2.2-5.5-7-5.5 0 3.5 2.2 5.5 7 5.5z',
  ],
  insights: ['M5 20V11M12 20V5M19 20v-6'],
  rules: [
    'M4 7h9M17 7h3M4 17h3M11 17h9',
    'M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    'M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  ],
  shield: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'],
  shieldCheck: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 'M8.5 12l2.5 2.5 4.5-5'],
  check: ['M5 12l5 5 9-10'],
  close: ['M6 6l12 12M18 6L6 18'],
  chevronLeft: ['M15 6l-6 6 6 6'],
  chevronRight: ['M9 6l6 6-6 6'],
  arrowRight: ['M5 12h14M13 6l6 6-6 6'],
  clock: ['M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18', 'M12 7v5l3 2'],
  message: ['M4 5h16v11H8l-4 4z'],
  lock: [
    'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z',
    'M8 11V7a4 4 0 0 1 8 0v4',
  ],
  book: [
    'M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5z',
    'M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z',
  ],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.9 1.9 0 0 0 3.4 0'],
  plus: ['M5 12h14M12 5v14'],
  minus: ['M5 12h14'],
  refresh: ['M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6'],
  study: ['M3 9l9-5 9 5-9 5z', 'M7 11.5V16c0 1.5 2.5 3 5 3s5-1.5 5-3v-4.5'],
  fitness: ['M3 12h2M19 12h2M6 8v8M18 8v8M9 10v4M15 10v4M9 12h6'],
  people: [
    'M9 5a3 3 0 1 1 0 6a3 3 0 1 1 0-6',
    'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6',
    'M16 5a3 3 0 0 1 0 6',
    'M21 20c0-3-2-5.5-5-6',
  ],
  pencil: ['M4 20l4-1 11-11-3-3L5 16z', 'M14 7l3 3'],
  externalLink: ['M14 4h6v6M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
  accessibility: ['M12 3.5a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3', 'M5 8.5l7 1.5 7-1.5M12 10v4M9 20l3-6 3 6'],
  layers: ['M4 9h11v11H4z', 'M9 4h11v11h-5'],
  battery: ['M3 7h15a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3z', 'M22 11v2M7 10v4M11 10v4'],
  power: ['M12 3v8', 'M6.3 6.3a8 8 0 1 0 11.4 0'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6'],
  wind: ['M3 9h11a3 3 0 1 0-3-3', 'M3 15h15a3 3 0 1 1-3 3', 'M3 12h7'],
  walk: ['M13 3.5a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3', 'M10 21l2-6 3 3v3M7 12l3-4 4 1 2 3M12 15l-2-3'],
  phone: [
    'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  ],
  water: ['M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'],
  play: ['M7 4.5v15l13-7.5z'],
} as const;

export type IconName = keyof typeof paths;
export const iconNames = Object.keys(paths) as IconName[];

export type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorToken;
  strokeWidth?: number;
};

/** Decorative by default: pair it with a text label or an `accessibilityLabel` on the parent. */
export function Icon({ name, size = 22, color = 'text', strokeWidth = 2 }: IconProps) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={colors[color]}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round">
        {paths[name].map((d) => (
          <Path key={d} d={d} />
        ))}
      </Svg>
    </View>
  );
}
