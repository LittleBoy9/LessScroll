import { ReelGuard } from '@modules/reel-guard';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Icon, ProgressBar, ProgressRing, Screen, Text } from '@/components/ui';
import { trackedAppCatalog } from '@/features/apps/catalog';
import { useProtectionEnabled, useTodayStats } from '@/features/detection/useToday';
import { useSettings } from '@/features/settings/store';
import { colors, radii, spacing } from '@/theme';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}

export default function TodayScreen() {
  const settings = useSettings();
  const stats = useTodayStats();
  const protectedNow = useProtectionEnabled();

  const countsMinutes = settings.budgetUnit === 'minutes';
  const budget = countsMinutes ? settings.minuteBudget : settings.reelBudget;
  const used = stats ? (countsMinutes ? Math.floor(stats.shortVideoMs / 60000) : stats.reels) : 0;
  const left = Math.max(0, budget - used);
  const unit = countsMinutes ? 'min' : 'reels';
  const apps = trackedAppCatalog.filter((a) => settings.trackedApps[a.id]);

  return (
    <Screen scroll>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text variant="caption" color="textMuted">
            {todayLabel()}
          </Text>
          <Text variant="title">{greeting()}</Text>
        </View>
        <ProtectionChip enabled={protectedNow} />
      </View>

      {ReelGuard ? null : (
        <Card tone="ember">
          <Text variant="label">Counting needs the LessScroll app build</Text>
          <Text variant="caption" color="textSecondary">
            {"Expo Go can't run the reel counter. Install the development build to see real numbers."}
          </Text>
        </Card>
      )}

      <Card radius="xl" padding="lg" style={styles.hero}>
        <View style={styles.heroRow}>
          <ProgressRing
            progress={budget ? used / budget : 0}
            size={160}
            accessibilityLabel={`${used} of ${budget} ${unit} used today`}>
            <Text variant="display" style={styles.ringNumber}>
              {left}
            </Text>
            <Text variant="caption" color="textSecondary">
              {countsMinutes ? 'minutes left' : 'reels left'}
            </Text>
          </ProgressRing>
          <View style={styles.heroStats}>
            <Text variant="overline" color="textMuted">
              Used
            </Text>
            <Text variant="heading">
              {used}{' '}
              <Text variant="label" color="textMuted">
                of {budget}
              </Text>
            </Text>
            <Text variant="caption" color="textMuted">
              Resets at midnight
            </Text>
          </View>
        </View>

        <View style={styles.apps}>
          {apps.map((app) => {
            const count = countsMinutes
              ? Math.floor((stats?.msByPackage[app.androidPackage] ?? 0) / 60000)
              : (stats?.reelsByPackage[app.androidPackage] ?? 0);
            return (
              <View key={app.id} style={styles.appRow}>
                <View style={styles.appTop}>
                  <Text variant="caption" color="textSecondary">
                    {app.name}
                  </Text>
                  <Text variant="label">{count}</Text>
                </View>
                <ProgressBar progress={budget ? count / budget : 0} />
              </View>
            );
          })}
        </View>
      </Card>

      {__DEV__ ? (
        <View style={styles.dev}>
          <Text variant="overline" color="textMuted">
            Development
          </Text>
          <Button
            label="Detection lab"
            variant="secondary"
            icon="eye"
            iconPosition="start"
            onPress={() => router.push('/detection-lab')}
          />
          <Button label="UI gallery" variant="ghost" size="md" onPress={() => router.push('/ui-gallery')} />
          <Button label="Restart onboarding" variant="ghost" size="md" onPress={settings.resetAll} />
        </View>
      ) : null}
    </Screen>
  );
}

function ProtectionChip({ enabled }: { enabled: boolean | null }) {
  if (enabled === null) return null;
  const on = enabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? 'Protection is on' : 'Protection is off. Open the Detection lab'}
      onPress={() => (__DEV__ ? router.push('/detection-lab') : undefined)}
      style={[styles.chip, { backgroundColor: on ? colors.mintSoft : colors.emberSoft }]}>
      <Icon name={on ? 'shieldCheck' : 'shield'} size={16} color={on ? 'mintText' : 'ember'} />
      <Text variant="label" color={on ? 'mintText' : 'ember'} style={styles.chipText}>
        {on ? 'Protected' : 'Off'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  flex: {
    flex: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
  },
  chipText: {
    fontSize: 13,
  },
  hero: {
    gap: spacing.lg,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  ringNumber: {
    fontSize: 52,
    lineHeight: 56,
  },
  heroStats: {
    flex: 1,
    gap: 4,
  },
  apps: {
    gap: spacing.sm,
  },
  appRow: {
    gap: 6,
  },
  appTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dev: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
});
