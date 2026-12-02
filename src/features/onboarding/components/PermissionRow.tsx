import { StyleSheet, View } from 'react-native';

import { Button, Icon, Text } from '@/components/ui';
import type { PermissionRowState } from '@/features/permissions/usePermissions';
import { colors, radii, spacing } from '@/theme';

type PermissionRowProps = {
  permission: PermissionRowState;
  onAllow: () => void;
};

export function PermissionRow({ permission: p, onAllow }: PermissionRowProps) {
  const tag = p.required ? 'Required' : p.tag;
  return (
    <View style={[styles.card, p.done && styles.cardDone]}>
      <View style={[styles.tile, { backgroundColor: colors[p.tintSoft] }]}>
        <Icon name={p.icon} size={20} color={p.tint} strokeWidth={1.9} />
      </View>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Text variant="label">{p.name}</Text>
          {tag ? (
            <View style={[styles.tag, p.required ? styles.tagRequired : styles.tagOptional]}>
              <Text variant="caption" color={p.required ? 'peach' : 'textSecondary'} style={styles.tagText}>
                {tag}
              </Text>
            </View>
          ) : null}
        </View>
        <Text variant="caption" color="textMuted">
          {p.why}
        </Text>
      </View>
      {p.done ? (
        <View accessible accessibilityRole="image" accessibilityLabel={`${p.name} allowed`} style={styles.check}>
          <Icon name="check" size={16} color="night" strokeWidth={3} />
        </View>
      ) : (
        <Button label="Allow" size="sm" onPress={onAllow} accessibilityLabel={`Allow ${p.name}`} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.dusk,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardDone: {
    backgroundColor: colors.navBar,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 8,
  },
  tagRequired: {
    backgroundColor: colors.emberSoft,
  },
  tagOptional: {
    backgroundColor: colors.duskRaised,
  },
  tagText: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  check: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
