import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text, type IconName } from '@/components/ui';
import { colors, radii, spacing, type ColorToken } from '@/theme';

type GoalTileProps = {
  title: string;
  subtitle: string;
  icon: IconName;
  tint: ColorToken;
  selected: boolean;
  onPress: () => void;
};

export function GoalTile({ title, subtitle, icon, tint, selected, onPress }: GoalTileProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        selected ? styles.selected : styles.idle,
        pressed && styles.pressed,
      ]}>
      <View style={styles.top}>
        <Icon name={icon} size={28} color={tint} strokeWidth={1.8} />
        <View style={[styles.dot, selected ? styles.dotOn : styles.dotOff]}>
          {selected ? <Icon name="check" size={14} color="onEmber" strokeWidth={3} /> : null}
        </View>
      </View>
      <Text variant="bodyStrong">{title}</Text>
      <Text variant="caption" color="textMuted" style={styles.sub}>
        {subtitle}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 128,
    borderRadius: 20,
    borderWidth: 1.5,
    padding: spacing.md,
    gap: 4,
  },
  idle: {
    backgroundColor: colors.dusk,
    borderColor: colors.line,
  },
  selected: {
    backgroundColor: colors.emberSoft,
    borderColor: colors.ember,
  },
  pressed: {
    opacity: 0.85,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: {
    backgroundColor: colors.ember,
  },
  dotOff: {
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
  },
  sub: {
    marginTop: -2,
  },
});
