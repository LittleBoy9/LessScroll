import { NativeModule, requireOptionalNativeModule } from 'expo';

export type TodayStats = {
  /** Local date, yyyy-MM-dd. */
  date: string;
  reels: number;
  shortVideoMs: number;
  reelsByPackage: Record<string, number>;
  msByPackage: Record<string, number>;
};

export type ReelGuardEvents = {
  onShortVideoChange(event: { package: string; active: boolean }): void;
  onReel(event: { package: string; reels: number; packageReels: number }): void;
  onBudgetReached(event: { used: number; budget: number; unit: 'reels' | 'minutes' }): void;
  onDebugIds(event: { package: string; ids: string[]; scrollSource: string | null; active: boolean }): void;
};

declare class ReelGuardNativeModule extends NativeModule<ReelGuardEvents> {
  isAccessibilityServiceEnabled(): boolean;
  isServiceRunning(): boolean;
  hasUsageAccess(): boolean;
  isIgnoringBatteryOptimizations(): boolean;
  setConfig(budget: number, unit: 'reels' | 'minutes', rulesJson: string, counterEnabled: boolean): void;
  getToday(): TodayStats;
  resetToday(): void;
  setDebugCapture(enabled: boolean): void;
}

/**
 * The Android detection module. `null` in Expo Go, on web and on iOS, where the
 * native code isn't available; callers must handle that.
 */
export const ReelGuard = requireOptionalNativeModule<ReelGuardNativeModule>('ReelGuard');
