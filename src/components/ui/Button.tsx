import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, minTouch, radii, spacing, type ColorToken } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'ink' | 'inkGhost';
type Size = 'lg' | 'md' | 'sm';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconPosition?: 'start' | 'end';
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const variantStyles: Record<Variant, { bg: string; border: string; text: ColorToken }> = {
  primary: { bg: colors.ember, border: colors.ember, text: 'onEmber' },
  secondary: { bg: 'transparent', border: colors.lineStrong, text: 'text' },
  ghost: { bg: 'transparent', border: 'transparent', text: 'textSecondary' },
  ink: { bg: colors.ink, border: colors.ink, text: 'paper' },
  inkGhost: { bg: 'transparent', border: 'transparent', text: 'inkMuted' },
};

const sizeStyles: Record<Size, { height: number; radius: number; paddingX: number }> = {
  lg: { height: 56, radius: radii.md, paddingX: spacing.xl },
  md: { height: 48, radius: 16, paddingX: spacing.lg },
  sm: { height: 36, radius: radii.pill, paddingX: 14 },
};

/**
 * The one thing on a screen the person should tap gets `primary` (ember).
 * Everything else is `secondary` or `ghost`. On paper surfaces use `ink` and `inkGhost`.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconPosition = 'end',
  disabled = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const v = variantStyles[variant];
  const s = sizeStyles[size];
  const textColor: ColorToken = disabled ? 'textMuted' : v.text;
  const isGhost = variant === 'ghost' || variant === 'inkGhost';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={s.height < minTouch ? (minTouch - s.height) / 2 : undefined}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: s.height,
          borderRadius: s.radius,
          paddingHorizontal: s.paddingX,
          backgroundColor: disabled && !isGhost ? colors.dusk : v.bg,
          borderColor: disabled && !isGhost ? colors.lineStrong : v.border,
        },
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <View style={[styles.row, iconPosition === 'start' && styles.rowReverse]}>
        <Text variant={size === 'sm' ? 'label' : 'button'} color={textColor}>
          {label}
        </Text>
        {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} color={textColor} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
});
