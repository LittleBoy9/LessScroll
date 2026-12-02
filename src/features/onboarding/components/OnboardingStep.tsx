import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

export const ONBOARDING_STEPS = 3;

type OnboardingStepProps = {
  step: number;
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Pinned to the bottom: the step's main action. */
  footer: ReactNode;
};

/** Shared frame for each onboarding step: back button, progress, title and a pinned footer. */
export function OnboardingStep({ step, title, subtitle, children, footer }: OnboardingStepProps) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={() => router.back()} />
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Step ${step} of ${ONBOARDING_STEPS}`}
          style={styles.bars}>
          {Array.from({ length: ONBOARDING_STEPS }, (_, i) => (
            <View key={i} style={[styles.bar, i < step && styles.barDone]} />
          ))}
        </View>
        <Text variant="label" color="textMuted" style={styles.count}>
          {step}/{ONBOARDING_STEPS}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="title" style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text color="textSecondary" style={styles.subtitle}>
          {subtitle}
        </Text>
        {children}
      </ScrollView>

      <View style={styles.footer}>{footer}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.night,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
  },
  barDone: {
    backgroundColor: colors.ember,
  },
  count: {
    width: 32,
    textAlign: 'right',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  title: {
    fontSize: 30,
    lineHeight: 34,
  },
  subtitle: {
    marginTop: -spacing.xs,
    fontSize: 15,
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
});
