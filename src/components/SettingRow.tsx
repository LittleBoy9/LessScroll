import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

type SettingRowProps = {
  title: string;
  note?: string;
  /** The control on the right: a switch, a button, a value. */
  children?: ReactNode;
  divider?: boolean;
};

export function SettingRow({ title, note, children, divider = false }: SettingRowProps) {
  return (
    <View style={[styles.row, divider && styles.divider]}>
      <View style={styles.text}>
        <Text variant="bodyStrong" style={styles.title}>
          {title}
        </Text>
        {note ? (
          <Text variant="caption" color="textMuted">
            {note}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Text variant="overline" color="textMuted" style={styles.section}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: spacing.sm,
    minHeight: 60,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
  },
  section: {
    marginTop: spacing.md,
    marginLeft: 4,
  },
});
