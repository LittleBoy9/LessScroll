import { setReelGuardConfig } from '@modules/reel-guard';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';

import { trackedAppCatalog } from '@/features/apps/catalog';
import { useSettings } from '@/features/settings/store';

import { detectionRules } from './rules';

/**
 * Keeps the native counter's config in step with the person's settings.
 * The native side stores it, so counting keeps working when JS isn't running.
 */
export function useDetectionSync() {
  const budgetUnit = useSettings((s) => s.budgetUnit);
  const budget = useSettings((s) => (s.budgetUnit === 'reels' ? s.reelBudget : s.minuteBudget));
  const trackedApps = useSettings((s) => s.trackedApps);
  const onboardingComplete = useSettings((s) => s.onboardingComplete);

  useEffect(() => {
    const rules = Object.fromEntries(
      trackedAppCatalog
        .filter((app) => trackedApps[app.id])
        .map((app) => [app.androidPackage, detectionRules[app.id]]),
    );
    setReelGuardConfig({
      budget,
      unit: budgetUnit,
      rules,
      counterEnabled: true,
      // Don't interrupt anyone before they've finished setting up.
      pauseEnabled: onboardingComplete,
      pauseUrl: Linking.createURL('pause'),
    });
  }, [budget, budgetUnit, trackedApps, onboardingComplete]);
}
