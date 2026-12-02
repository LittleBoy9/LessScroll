import { ReelGuard, type TodayStats } from '@modules/reel-guard';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Today's counts from the native counter, live while the app is open. `null` without the native module. */
export function useTodayStats(): TodayStats | null {
  const [stats, setStats] = useState<TodayStats | null>(() => ReelGuard?.getToday() ?? null);

  useEffect(() => {
    const guard = ReelGuard;
    if (!guard) return;
    const read = () => setStats(guard.getToday());
    const subs = [
      guard.addListener('onReel', read),
      guard.addListener('onShortVideoChange', read),
      AppState.addEventListener('change', (state) => {
        if (state === 'active') read();
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  return stats;
}

/** Whether the Accessibility service is switched on, re-checked when the app returns to the front. */
export function useProtectionEnabled(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(
    () => ReelGuard?.isAccessibilityServiceEnabled() ?? null,
  );

  useEffect(() => {
    const guard = ReelGuard;
    if (!guard) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setEnabled(guard.isAccessibilityServiceEnabled());
    });
    return () => sub.remove();
  }, []);

  return enabled;
}
