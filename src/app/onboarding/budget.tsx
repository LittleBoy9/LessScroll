import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Icon, SegmentedControl, Text } from '@/components/ui';
import { trackedAppCatalog } from '@/features/apps/catalog';
import { AppToggleRow } from '@/features/onboarding/components/AppToggleRow';
import { OnboardingStep } from '@/features/onboarding/components/OnboardingStep';
import { BUDGET_MAX, BUDGET_MIN, useSettings, type BudgetUnit } from '@/features/settings/store';
import { colors, spacing } from '@/theme';

const unitOptions = [
  { value: 'reels', label: 'Reels' },
  { value: 'minutes', label: 'Minutes' },
] as const satisfies readonly { value: BudgetUnit; label: string }[];

export default function BudgetScreen() {
  const unit = useSettings((s) => s.budgetUnit);
  const value = useSettings((s) => (s.budgetUnit === 'reels' ? s.reelBudget : s.minuteBudget));
  const setUnit = useSettings((s) => s.setBudgetUnit);
  const stepBudget = useSettings((s) => s.stepBudget);
  const trackedApps = useSettings((s) => s.trackedApps);
  const toggleApp = useSettings((s) => s.toggleApp);

  const unitLabel = unit === 'reels' ? 'reels a day, across apps' : 'minutes a day, across apps';
  const anyAppOn = Object.values(trackedApps).some(Boolean);

  return (
    <OnboardingStep
      step={2}
      title="Set your daily budget"
      subtitle="Counting reels gives the feed an end. You can lower it any time; raising it waits 24 hours."
      footer={
        <Button
          label={anyAppOn ? 'Continue' : 'Turn on at least one app'}
          disabled={!anyAppOn}
          onPress={() => router.push('/onboarding/permissions')}
        />
      }>
      <Card radius="lg" padding="xs" style={styles.budgetCard}>
        <SegmentedControl
          accessibilityLabel="Count by"
          options={unitOptions}
          value={unit}
          onChange={setUnit}
        />
        <View style={styles.stepper}>
          <StepButton
            icon="minus"
            label="Decrease budget"
            disabled={value <= BUDGET_MIN}
            onPress={() => stepBudget(-1)}
          />
          <View
            style={styles.value}
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${value} ${unitLabel}`}>
            <Text variant="display" color="ember" style={styles.number}>
              {value}
            </Text>
            <Text variant="label" color="textSecondary">
              {unitLabel}
            </Text>
          </View>
          <StepButton
            icon="plus"
            label="Increase budget"
            disabled={value >= BUDGET_MAX}
            onPress={() => stepBudget(1)}
          />
        </View>
      </Card>

      <Text variant="overline" color="textMuted" style={styles.sectionLabel}>
        Count it in
      </Text>
      <Card radius="lg" padding={0}>
        {trackedAppCatalog.map((app, i) => (
          <AppToggleRow
            key={app.id}
            name={app.name}
            note={app.note}
            initials={app.initials}
            tint={app.tint}
            value={trackedApps[app.id]}
            onToggle={() => toggleApp(app.id)}
            showDivider={i < trackedAppCatalog.length - 1}
          />
        ))}
      </Card>

      <View style={styles.reassure}>
        <Icon name="message" size={16} color="mintText" />
        <Text variant="caption" color="mintText" style={styles.reassureText}>
          Messages, Stories and posting always stay open.
        </Text>
      </View>
    </OnboardingStep>
  );
}

function StepButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'plus' | 'minus';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.stepButton, disabled && styles.stepDisabled, pressed && styles.stepPressed]}>
      <Icon name={icon} color={disabled ? 'textMuted' : 'text'} strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  budgetCard: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  value: {
    alignItems: 'center',
    flex: 1,
  },
  number: {
    fontSize: 72,
    lineHeight: 76,
    letterSpacing: -3,
  },
  stepButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: {
    opacity: 0.4,
  },
  stepPressed: {
    backgroundColor: colors.duskRaised,
  },
  sectionLabel: {
    marginTop: spacing.xs,
    marginBottom: -spacing.xs,
  },
  reassure: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  reassureText: {
    fontSize: 13,
  },
});
