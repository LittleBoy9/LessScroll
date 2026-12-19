import { NativeModule, requireOptionalNativeModule } from 'expo';

export type TodayStats = {
  /** Local date, yyyy-MM-dd. */
  date: string;
  reels: number;
  shortVideoMs: number;
  reelsByPackage: Record<string, number>;
  msByPackage: Record<string, number>;
  /** Extra reels (or minutes) added by unlocks today. */
  extra: number;
  /** Unlocks used today. */
  unlocks: number;
  /** Times the pause card was shown today. */
  pauses: number;
  /** Reels per hour of the day (24 entries). */
  reelsByHour: number[];
  /** Time in apps limited as a whole, by package. Not included in `shortVideoMs`. */
  appMsByPackage: Record<string, number>;
  /** Extra minutes unlocked today for apps limited as a whole. */
  appExtraByPackage: Record<string, number>;
};

export type ReelGuardConfig = {
  budget: number;
  unit: 'reels' | 'minutes';
  /** Package name -> view IDs that mark its short-video screen ("*" = whole app). */
  rules: Record<string, string[]>;
  counterEnabled: boolean;
  /** Open the pause card when today's allowance is used up. */
  pauseEnabled: boolean;
  /** Deep link for the pause card; the native side adds `?package=` and `&reason=limit|quiet|app`. */
  pauseUrl: string;
  /** Minutes after midnight; `start > end` wraps past midnight. Short videos are paused inside these. */
  quietHours: { start: number; end: number }[];
  /** Show "N left" on the counter near the end of the allowance. */
  headsUp: boolean;
  /** Package name -> daily minutes, for apps limited as a whole (every screen, not just reels). */
  appLimits: Record<string, number>;
};

export type ReelGuardEvents = {
  onShortVideoChange(event: { package: string; active: boolean }): void;
  onReel(event: { package: string; reels: number; packageReels: number }): void;
  onBudgetReached(event: { used: number; budget: number; unit: 'reels' | 'minutes' }): void;
  onPause(event: { package: string }): void;
  onDebugIds(event: { package: string; ids: string[]; scrollSource: string | null; active: boolean }): void;
};

declare class ReelGuardNativeModule extends NativeModule<ReelGuardEvents> {
  isAccessibilityServiceEnabled(): boolean;
  isServiceRunning(): boolean;
  hasUsageAccess(): boolean;
  isIgnoringBatteryOptimizations(): boolean;
  setConfig(json: string): void;
  getToday(): TodayStats;
  /** Up to 60 recent days keyed by date (yyyy-MM-dd), including today. */
  getHistory(): Record<string, TodayStats>;
  resetToday(): void;
  grantExtra(amount: number): TodayStats;
  /** Extra minutes for one app limited as a whole; uses one of the day's unlocks. */
  grantAppExtra(packageName: string, minutes: number): TodayStats;
  /** Sends the person to the home screen. */
  goHome(): void;
  /** Reopens the app. With `leaveFeed`, presses Back once inside it to step out of Reels/Shorts. */
  returnToApp(packageName: string, leaveFeed: boolean): boolean;
  setDebugCapture(enabled: boolean): void;
}

export type ReelGuardModule = ReelGuardNativeModule;

/**
 * The Android detection module. `null` in Expo Go and on iOS, where the native
 * code isn't available; callers must handle that. Web uses demo data (index.web.ts).
 */
export const ReelGuard = requireOptionalNativeModule<ReelGuardNativeModule>('ReelGuard');

export function setReelGuardConfig(config: ReelGuardConfig) {
  ReelGuard?.setConfig(JSON.stringify(config));
}
