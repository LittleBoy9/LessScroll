import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { Mood } from '@/features/reflect/store';

const mouths: Record<Mood, string> = {
  0: 'M11 22c1.5-2 3-3 5-3s3.5 1 5 3',
  1: 'M11 21.5c2-.8 4-.8 10 0',
  2: 'M11 20.5h10',
  3: 'M11 19.5c1.5 2 3 3 5 3s3.5-1 5-3',
  4: 'M10.5 19c1.5 3 3.5 4 5.5 4s4-1 5.5-4',
};

/** Simple line face for the mood picker. Decorative: the label carries the meaning. */
export function MoodFace({ mood, color, size = 30 }: { mood: Mood; color: string; size?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <Circle cx={16} cy={16} r={13} stroke={color} strokeWidth={2} />
        <Circle cx={11.5} cy={13} r={1.6} fill={color} />
        <Circle cx={20.5} cy={13} r={1.6} fill={color} />
        <Path d={mouths[mood]} stroke={color} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
