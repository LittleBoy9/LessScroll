import { Pressable, StyleSheet } from 'react-native';

import { colors, minTouch, type ColorToken } from '@/theme';

import { Icon, type IconName } from './Icon';

export type IconButtonProps = {
  icon: IconName;
  /** Required: icon-only buttons have no visible text. */
  accessibilityLabel: string;
  onPress?: () => void;
  tone?: 'dusk' | 'paper';
};

export function IconButton({ icon, accessibilityLabel, onPress, tone = 'dusk' }: IconButtonProps) {
  const iconColor: ColorToken = tone === 'paper' ? 'ink' : 'text';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: tone === 'paper' ? colors.paperDeep : colors.dusk },
        pressed && styles.pressed,
      ]}>
      <Icon name={icon} size={20} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: minTouch,
    height: minTouch,
    borderRadius: minTouch / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
