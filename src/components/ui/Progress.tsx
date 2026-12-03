import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors, type ColorToken } from '@/theme';

const clamp = (n: number) => Math.min(1, Math.max(0, n));

export type ProgressRingProps = {
  /** 0 to 1. */
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: ColorToken;
  trackColor?: ColorToken;
  /** What a screen reader announces, e.g. "9 of 15 reels used today". */
  accessibilityLabel: string;
  children?: ReactNode;
};

export function ProgressRing({
  progress,
  size = 168,
  strokeWidth = 14,
  color = 'ember',
  trackColor = 'line',
  accessibilityLabel,
  children,
}: ProgressRingProps) {
  const r = (size - strokeWidth) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  const filled = circumference * clamp(progress);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}>
      {/* Rotated so the ring starts at 12 o'clock. */}
      <View style={styles.startAtTop}>
        <Svg width={size} height={size}>
          <Circle cx={c} cy={c} r={r} fill="none" stroke={colors[trackColor]} strokeWidth={strokeWidth} />
          {filled > 0 ? (
            <Circle
              cx={c}
              cy={c}
              r={r}
              fill="none"
              stroke={colors[color]}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${filled} ${circumference}`}
            />
          ) : null}
        </Svg>
      </View>
      {children ? <View style={styles.center}>{children}</View> : null}
    </View>
  );
}

export type ProgressBarProps = {
  /** 0 to 1. */
  progress: number;
  height?: number;
  color?: ColorToken;
  trackColor?: ColorToken;
};

export function ProgressBar({
  progress,
  height = 6,
  color = 'ember',
  trackColor = 'line',
}: ProgressBarProps) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamp(progress) * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: colors[trackColor] }}>
      <View
        style={{
          height,
          borderRadius: height / 2,
          width: `${clamp(progress) * 100}%`,
          backgroundColor: colors[color],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  startAtTop: {
    transform: [{ rotate: '-90deg' }],
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
