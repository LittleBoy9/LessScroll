import type { ReelGuardConfig, ReelGuardModule, TodayStats } from './index';

export type { ReelGuardConfig, ReelGuardEvents, ReelGuardModule, TodayStats } from './index';

/**
 * Web has no Accessibility service, so the web build shows believable demo
 * numbers instead. It is only used for UI previews and README screenshots.
 */

function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function hours(peak: number, total: number): number[] {
  const weights = Array.from({ length: 24 }, (_, h) => {
    const distance = Math.min(Math.abs(h - peak), 24 - Math.abs(h - peak));
    return h >= 8 || h <= 1 ? Math.max(0, 6 - distance) + 1 : 0;
  });
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => Math.round((w / sum) * total));
}

function day(date: Date, reels: number, pauses: number, unlocks: number): TodayStats {
  const instagram = Math.round(reels * 0.75);
  const minutes = Math.round(reels * 0.55);
  return {
    date: localDate(date),
    reels,
    shortVideoMs: minutes * 60000,
    reelsByPackage: { 'com.instagram.android': instagram, 'com.google.android.youtube': reels - instagram },
    msByPackage: {
      'com.instagram.android': Math.round(minutes * 0.75) * 60000,
      'com.google.android.youtube': Math.round(minutes * 0.25) * 60000,
    },
    extra: unlocks * 5,
    unlocks,
    pauses,
    reelsByHour: hours(22, reels),
    appMsByPackage: {},
    appExtraByPackage: {},
  };
}

// Oldest first: last week, then this week ending today. A gentle downward trend.
const REELS = [31, 28, 34, 26, 29, 24, 27, 22, 17, 14, 19, 12, 11, 9];
const PAUSES = [0, 1, 2, 1, 1, 0, 1, 1, 1, 0, 2, 1, 0, 0];
const UNLOCKS = [0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0];

function history(): Record<string, TodayStats> {
  const now = new Date();
  const out: Record<string, TodayStats> = {};
  REELS.forEach((reels, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (REELS.length - 1 - i));
    out[localDate(d)] = day(d, reels, PAUSES[i], UNLOCKS[i]);
  });
  return out;
}

const demo = {
  isAccessibilityServiceEnabled: () => true,
  isServiceRunning: () => true,
  hasUsageAccess: () => true,
  isIgnoringBatteryOptimizations: () => true,
  setConfig: (_json: string) => {},
  // The pause card only appears at the limit, so show a used-up day there.
  getToday: () => {
    const today = history()[localDate(new Date())];
    const atPause = typeof location !== 'undefined' && location.pathname.startsWith('/pause');
    return atPause ? day(new Date(), 15, 1, 0) : today;
  },
  getHistory: history,
  resetToday: () => {},
  grantExtra: () => history()[localDate(new Date())],
  grantAppExtra: () => history()[localDate(new Date())],
  goHome: () => {},
  returnToApp: () => false,
  setDebugCapture: () => {},
  addListener: () => ({ remove: () => {} }),
};

export const ReelGuard = demo as unknown as ReelGuardModule;

export function setReelGuardConfig(_config: ReelGuardConfig) {}
