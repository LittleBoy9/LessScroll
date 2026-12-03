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
};

export type ReelGuardConfig = {
  budget: number;
  unit: 'reels' | 'minutes';
  /** Package name -> view IDs that mark its short-video screen ("*" = whole app). */
  rules: Record<string, string[]>;
  counterEnabled: boolean;
  /** Open the pause card when today's allowance is used up. */
  pauseEnabled: boolean;
  /** Deep link for the pause card; the native side adds `?package=`. */
  pauseUrl: string;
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
  resetToday(): void;
  grantExtra(amount: number): TodayStats;
  /** Reopens the app. With `leaveFeed`, presses Back once inside it to step out of Reels/Shorts. */
  returnToApp(packageName: string, leaveFeed: boolean): boolean;
  setDebugCapture(enabled: boolean): void;
}

/**
 * The Android detection module. `null` in Expo Go, on web and on iOS, where the
 * native code isn't available; callers must handle that.
 */
export const ReelGuard = requireOptionalNativeModule<ReelGuardNativeModule>('ReelGuard');

export function setReelGuardConfig(config: ReelGuardConfig) {
  ReelGuard?.setConfig(JSON.stringify(config));
}
