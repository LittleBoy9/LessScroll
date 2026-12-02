import { StyleSheet, View } from 'react-native';

import { Switch, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

type AppToggleRowProps = {
  name: string;
  note: string;
  initials: string;
  tint: string;
  value: boolean;
  onToggle: () => void;
  showDivider: boolean;
};

export function AppToggleRow({ name, note, initials, tint, value, onToggle, showDivider }: AppToggleRowProps) {
  return (
    <View style={[styles.row, showDivider && styles.divider]}>
      <View style={[styles.tile, { backgroundColor: tint }, !value && styles.tileOff]}>
        <Text variant="label" style={styles.initials}>
          {initials}
        </Text>
      </View>
      <View style={styles.text}>
        <Text variant="bodyStrong" style={styles.name}>
          {name}
        </Text>
        <Text variant="caption" color="textMuted">
          {note}
        </Text>
      </View>
      <Switch value={value} onValueChange={onToggle} accessibilityLabel={`Count ${name}`} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: spacing.sm,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileOff: {
    opacity: 0.45,
  },
  initials: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 15,
    lineHeight: 20,
  },
});
