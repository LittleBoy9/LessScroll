import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui';
import { GoalTile } from '@/features/onboarding/components/GoalTile';
import { OnboardingStep } from '@/features/onboarding/components/OnboardingStep';
import { goalCatalog } from '@/features/settings/goals';
import { useSettings } from '@/features/settings/store';
import { spacing } from '@/theme';

export default function GoalsScreen() {
  const goals = useSettings((s) => s.goals);
  const toggleGoal = useSettings((s) => s.toggleGoal);

  const rows = [goalCatalog.slice(0, 2), goalCatalog.slice(2, 4), goalCatalog.slice(4, 6)];
  const next = () => router.push('/onboarding/budget');

  return (
    <OnboardingStep
      step={1}
      title="What do you want more time for?"
      subtitle="When you hit your limit, we'll suggest something from here instead. Pick as many as you like."
      footer={
        <>
          <Button
            label={goals.length > 0 ? `Continue · ${goals.length} picked` : 'Continue'}
            onPress={next}
          />
          <Button label="Skip for now" variant="ghost" size="md" onPress={next} />
        </>
      }>
      <View style={styles.grid}>
        {rows.map((row) => (
          <View key={row[0].id} style={styles.row}>
            {row.map((g) => (
              <GoalTile
                key={g.id}
                title={g.title}
                subtitle={g.subtitle}
                icon={g.icon}
                tint={g.tint}
                selected={goals.includes(g.id)}
                onPress={() => toggleGoal(g.id)}
              />
            ))}
          </View>
        ))}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
