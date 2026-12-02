import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Screen, Text } from '@/components/ui';
import { spacing } from '@/theme';

type ComingSoonProps = {
  title: string;
  description: string;
  /** The branch that will build this screen. */
  branch: string;
  children?: ReactNode;
};

/** Temporary tab content until each screen's feature branch lands. */
export function ComingSoon({ title, description, branch, children }: ComingSoonProps) {
  return (
    <Screen>
      <Text variant="title" style={styles.title}>
        {title}
      </Text>
      <Card style={styles.card}>
        <Text color="textSecondary">{description}</Text>
        <Text variant="caption" color="textMuted">
          Built in {branch}
        </Text>
      </Card>
      {children ? <View style={styles.extra}>{children}</View> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: spacing.md,
  },
  card: {
    gap: spacing.xs,
  },
  extra: {
    gap: spacing.sm,
  },
});
