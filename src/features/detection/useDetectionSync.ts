import { setReelGuardConfig } from '@modules/reel-guard';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { trackedAppCatalog } from '@/features/apps/catalog';
import { currentBudget, useSettings } from '@/features/settings/store';

import { detectionRules } from './rules';

const BEDTIME = { start: 23 * 60, end: 7 * 60 };
const MORNINGS = { start: 5 * 60, end: 9 * 60 };

/**
 * Keeps the native counter's config in step with the person's settings.
 * The native side stores it, so counting keeps working when JS isn't running.
 */
export function useDetectionSync() {
  const budgetUnit = useSettings((s) => s.budgetUnit);
  const budget = useSettings(currentBudget);
  const trackedApps = useSettings((s) => s.trackedApps);
  const appModes = useSettings((s) => s.appModes);
  const appMinutes = useSettings((s) => s.appMinutes);
  const onboardingComplete = useSettings((s) => s.onboardingComplete);
  const bedtime = useSettings((s) => s.quietHours.bedtime);
  const mornings = useSettings((s) => s.quietHours.mornings);
  const headsUp = useSettings((s) => s.headsUp);
  const applyPendingBudget = useSettings((s) => s.applyPendingBudget);

  // A raised budget takes effect after its wait; check on launch and whenever the app returns.
  useEffect(() => {
    applyPendingBudget();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') applyPendingBudget();
    });
    return () => sub.remove();
  }, [applyPendingBudget]);

  useEffect(() => {
    const on = trackedAppCatalog.filter((app) => trackedApps[app.id]);
    const rules = Object.fromEntries(
      on
        .filter((app) => appModes[app.id] !== 'app')
        .map((app) => [app.androidPackage, detectionRules[app.id]]),
    );
    const appLimits = Object.fromEntries(
      on
        .filter((app) => appModes[app.id] === 'app')
        .map((app) => [app.androidPackage, appMinutes[app.id]]),
    );
    setReelGuardConfig({
      budget,
      unit: budgetUnit,
      rules,
      counterEnabled: true,
      // Don't interrupt anyone before they've finished setting up.
      pauseEnabled: onboardingComplete,
      pauseUrl: Linking.createURL('pause'),
      quietHours: [...(bedtime ? [BEDTIME] : []), ...(mornings ? [MORNINGS] : [])],
      headsUp,
      appLimits,
    });
  }, [
    budget,
    budgetUnit,
    trackedApps,
    appModes,
    appMinutes,
    onboardingComplete,
    bedtime,
    mornings,
    headsUp,
  ]);
}
