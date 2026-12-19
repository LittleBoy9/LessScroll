import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { trackedAppCatalog, type TrackedAppId } from '@/features/apps/catalog';
import { deviceStorage } from '@/lib/storage';

import type { GoalId } from './goals';

export type BudgetUnit = 'reels' | 'minutes';

export const BUDGET_STEP = 5;
export const BUDGET_MIN = 5;
export const BUDGET_MAX = 60;

/** Raising a budget waits this long, so it can't be done on impulse mid-scroll. */
export const BUDGET_RAISE_DELAY_MS = 24 * 60 * 60 * 1000;
export const STRICT_MODE_DAYS = 7;
export const UNLOCK_OPTIONS = [0, 1, 3, 5] as const;

export type PendingBudget = { unit: BudgetUnit; value: number; effectiveAt: number };

/** How an app is limited: only its short-video screen by the daily budget, or the whole app by minutes. */
export type AppMode = 'reels' | 'app';

export const APP_MINUTES_STEP = 5;
export const APP_MINUTES_MIN = 5;
export const APP_MINUTES_MAX = 120;
export const APP_MINUTES_DEFAULT = 20;

type SettingsState = {
  onboardingComplete: boolean;
  goals: GoalId[];
  budgetUnit: BudgetUnit;
  reelBudget: number;
  minuteBudget: number;
  /** A budget increase waiting out its 24 hours. */
  pendingBudget: PendingBudget | null;
  trackedApps: Record<TrackedAppId, boolean>;
  /** Per app: count only Reels/Shorts, or limit the whole app by minutes. */
  appModes: Record<TrackedAppId, AppMode>;
  /** Daily minutes for apps limited as a whole. */
  appMinutes: Record<TrackedAppId, number>;
  /** The person saw and agreed to the Accessibility disclosure (Play policy requirement). */
  accessibilityDisclosureAccepted: boolean;
  /** How many times a day the pause card can be unlocked for a few more reels. */
  extraUnlocksPerDay: number;
  /** Epoch ms. While in the future: no unlocks, no budget increases, can't be switched off. */
  strictUntil: number | null;
  quietHours: { bedtime: boolean; mornings: boolean };
  headsUp: boolean;
  eveningCheckIn: boolean;
};

type SettingsActions = {
  toggleGoal: (goal: GoalId) => void;
  setBudgetUnit: (unit: BudgetUnit) => void;
  /** Onboarding: changes apply at once. */
  stepBudget: (direction: 1 | -1) => void;
  /** Rules: lowering applies at once, raising waits 24 hours. */
  requestBudget: (value: number) => void;
  cancelPendingBudget: () => void;
  /** Applies a pending increase once its time has come. Safe to call often. */
  applyPendingBudget: (now?: number) => void;
  toggleApp: (app: TrackedAppId) => void;
  setAppMode: (app: TrackedAppId, mode: AppMode) => void;
  /** Lowering is instant; raising isn't allowed in strict mode. */
  setAppMinutes: (app: TrackedAppId, minutes: number) => void;
  acceptAccessibilityDisclosure: () => void;
  completeOnboarding: () => void;
  setExtraUnlocksPerDay: (n: number) => void;
  startStrictMode: () => void;
  setQuietHour: (key: 'bedtime' | 'mornings', on: boolean) => void;
  setHeadsUp: (on: boolean) => void;
  setEveningCheckIn: (on: boolean) => void;
  /** Development helper: start onboarding again with default settings. */
  resetAll: () => void;
};

export type Settings = SettingsState & SettingsActions;

const defaultTrackedApps = Object.fromEntries(
  trackedAppCatalog.map((app) => [app.id, app.defaultOn]),
) as Record<TrackedAppId, boolean>;

const defaultAppModes = Object.fromEntries(trackedAppCatalog.map((app) => [app.id, 'reels'])) as Record<
  TrackedAppId,
  AppMode
>;

const defaultAppMinutes = Object.fromEntries(
  trackedAppCatalog.map((app) => [app.id, APP_MINUTES_DEFAULT]),
) as Record<TrackedAppId, number>;

const initialState: SettingsState = {
  onboardingComplete: false,
  goals: ['reading', 'sleep'],
  budgetUnit: 'reels',
  reelBudget: 15,
  minuteBudget: 15,
  pendingBudget: null,
  trackedApps: defaultTrackedApps,
  appModes: defaultAppModes,
  appMinutes: defaultAppMinutes,
  accessibilityDisclosureAccepted: false,
  extraUnlocksPerDay: 3,
  strictUntil: null,
  quietHours: { bedtime: true, mornings: false },
  headsUp: true,
  eveningCheckIn: true,
};

const clampBudget = (n: number) => Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, n));
const budgetKey = (unit: BudgetUnit) => (unit === 'reels' ? 'reelBudget' : 'minuteBudget');

export function isStrict(s: Pick<SettingsState, 'strictUntil'>, now = Date.now()): boolean {
  return s.strictUntil !== null && s.strictUntil > now;
}

/** Unlocks actually allowed today: none in strict mode. */
export function effectiveUnlocks(s: Pick<SettingsState, 'strictUntil' | 'extraUnlocksPerDay'>): number {
  return isStrict(s) ? 0 : s.extraUnlocksPerDay;
}

export function currentBudget(s: Pick<SettingsState, 'budgetUnit' | 'reelBudget' | 'minuteBudget'>): number {
  return s.budgetUnit === 'reels' ? s.reelBudget : s.minuteBudget;
}

export const useSettings = create<Settings>()(
  persist(
    (set, get) => ({
      ...initialState,
      toggleGoal: (goal) =>
        set((s) => ({
          goals: s.goals.includes(goal) ? s.goals.filter((g) => g !== goal) : [...s.goals, goal],
        })),
      setBudgetUnit: (budgetUnit) => set({ budgetUnit, pendingBudget: null }),
      stepBudget: (direction) =>
        set((s) => {
          const key = budgetKey(s.budgetUnit);
          return { [key]: clampBudget(s[key] + direction * BUDGET_STEP) };
        }),
      requestBudget: (value) =>
        set((s) => {
          const key = budgetKey(s.budgetUnit);
          const next = clampBudget(value);
          if (next <= s[key]) return { [key]: next, pendingBudget: null };
          if (isStrict(s)) return {};
          return {
            pendingBudget: { unit: s.budgetUnit, value: next, effectiveAt: Date.now() + BUDGET_RAISE_DELAY_MS },
          };
        }),
      cancelPendingBudget: () => set({ pendingBudget: null }),
      applyPendingBudget: (now = Date.now()) => {
        const p = get().pendingBudget;
        if (!p || p.effectiveAt > now) return;
        set({ [budgetKey(p.unit)]: p.value, pendingBudget: null });
      },
      toggleApp: (app) => set((s) => ({ trackedApps: { ...s.trackedApps, [app]: !s.trackedApps[app] } })),
      setAppMode: (app, mode) => set((s) => ({ appModes: { ...s.appModes, [app]: mode } })),
      setAppMinutes: (app, minutes) =>
        set((s) => {
          const next = Math.min(APP_MINUTES_MAX, Math.max(APP_MINUTES_MIN, minutes));
          if (next > s.appMinutes[app] && isStrict(s)) return {};
          return { appMinutes: { ...s.appMinutes, [app]: next } };
        }),
      acceptAccessibilityDisclosure: () => set({ accessibilityDisclosureAccepted: true }),
      completeOnboarding: () => set({ onboardingComplete: true }),
      setExtraUnlocksPerDay: (n) => set((s) => (isStrict(s) ? {} : { extraUnlocksPerDay: n })),
      startStrictMode: () =>
        set({ strictUntil: Date.now() + STRICT_MODE_DAYS * 24 * 60 * 60 * 1000, pendingBudget: null }),
      setQuietHour: (key, on) => set((s) => ({ quietHours: { ...s.quietHours, [key]: on } })),
      setHeadsUp: (headsUp) => set({ headsUp }),
      setEveningCheckIn: (eveningCheckIn) => set({ eveningCheckIn }),
      resetAll: () => set(initialState),
    }),
    {
      name: 'lessscroll.settings',
      version: 1,
      storage: createJSONStorage(() => deviceStorage),
      partialize: (s): SettingsState => ({
        onboardingComplete: s.onboardingComplete,
        goals: s.goals,
        budgetUnit: s.budgetUnit,
        reelBudget: s.reelBudget,
        minuteBudget: s.minuteBudget,
        pendingBudget: s.pendingBudget,
        trackedApps: s.trackedApps,
        appModes: s.appModes,
        appMinutes: s.appMinutes,
        accessibilityDisclosureAccepted: s.accessibilityDisclosureAccepted,
        extraUnlocksPerDay: s.extraUnlocksPerDay,
        strictUntil: s.strictUntil,
        quietHours: s.quietHours,
        headsUp: s.headsUp,
        eveningCheckIn: s.eveningCheckIn,
      }),
      // New settings fields keep their defaults; apps added later get their default on/off state.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          ...saved,
          trackedApps: { ...defaultTrackedApps, ...saved.trackedApps },
          appModes: { ...defaultAppModes, ...saved.appModes },
          appMinutes: { ...defaultAppMinutes, ...saved.appMinutes },
          quietHours: { ...initialState.quietHours, ...saved.quietHours },
        };
      },
    },
  ),
);
