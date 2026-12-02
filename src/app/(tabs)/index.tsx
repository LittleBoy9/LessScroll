import { router } from 'expo-router';

import { ComingSoon } from '@/components/ComingSoon';
import { Button, Card, Text } from '@/components/ui';
import { trackedAppCatalog } from '@/features/apps/catalog';
import { goalCatalog } from '@/features/settings/goals';
import { useSettings } from '@/features/settings/store';

export default function TodayScreen() {
  const settings = useSettings();
  const budget =
    settings.budgetUnit === 'reels' ? `${settings.reelBudget} reels` : `${settings.minuteBudget} minutes`;
  const apps = trackedAppCatalog.filter((a) => settings.trackedApps[a.id]).map((a) => a.name);
  const goals = goalCatalog.filter((g) => settings.goals.includes(g.id)).map((g) => g.title);

  return (
    <ComingSoon
      title="Today"
      description="Reels left today, minutes taken back, your current book and protection status."
      branch="feature/reels-detection">
      <Card tone="raised" style={{ gap: 4 }}>
        <Text variant="overline" color="textMuted">
          Your setup
        </Text>
        <Text>Budget: {budget} a day</Text>
        <Text color="textSecondary">Counting: {apps.join(', ') || 'no apps'}</Text>
        <Text color="textSecondary">Goals: {goals.join(', ') || 'none picked'}</Text>
      </Card>
      {__DEV__ ? (
        <>
          <Button
            label="Open UI gallery"
            variant="secondary"
            icon="arrowRight"
            onPress={() => router.push('/ui-gallery')}
          />
          <Button label="Restart onboarding (dev)" variant="ghost" size="md" onPress={settings.resetAll} />
        </>
      ) : null}
    </ComingSoon>
  );
}
