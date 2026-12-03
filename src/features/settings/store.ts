import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { trackedAppCatalog, type TrackedAppId } from '@/features/apps/catalog';
import { deviceStorage } from '@/lib/storage';

import type { GoalId } from './goals';

export type BudgetUnit = 'reels' | 'minutes';

export const BUDGET_STEP = 5;
export const BUDGET_MIN = 5;
export const BUDGET_MAX = 60;

type SettingsState = {
  onboardingComplete: boolean;
  goals: GoalId[];
  budgetUnit: BudgetUnit;
  reelBudget: number;
  minuteBudget: number;
  trackedApps: Record<TrackedAppId, boolean>;
  /** The person saw and agreed to the Accessibility disclosure (Play policy requirement). */
  accessibilityDisclosureAccepted: boolean;
  /** How many times a day the pause card can be unlocked for a few more reels. 0 = strict. */
  extraUnlocksPerDay: number;
};

type SettingsActions = {
  toggleGoal: (goal: GoalId) => void;
  setBudgetUnit: (unit: BudgetUnit) => void;
  stepBudget: (direction: 1 | -1) => void;
  toggleApp: (app: TrackedAppId) => void;
  acceptAccessibilityDisclosure: () => void;
  completeOnboarding: () => void;
  /** Development helper: start onboarding again with default settings. */
  resetAll: () => void;
};

const defaultTrackedApps = Object.fromEntries(
  trackedAppCatalog.map((app) => [app.id, app.defaultOn]),
) as Record<TrackedAppId, boolean>;

const initialState: SettingsState = {
  onboardingComplete: false,
  goals: ['reading', 'sleep'],
  budgetUnit: 'reels',
  reelBudget: 15,
  minuteBudget: 15,
  trackedApps: defaultTrackedApps,
  accessibilityDisclosureAccepted: false,
  extraUnlocksPerDay: 3,
};

const clampBudget = (n: number) => Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, n));

export const useSettings = create<SettingsState & SettingsActions>()(
  persist(
    (set) => ({
      ...initialState,
      toggleGoal: (goal) =>
        set((s) => ({
          goals: s.goals.includes(goal) ? s.goals.filter((g) => g !== goal) : [...s.goals, goal],
        })),
      setBudgetUnit: (budgetUnit) => set({ budgetUnit }),
      stepBudget: (direction) =>
        set((s) =>
          s.budgetUnit === 'reels'
            ? { reelBudget: clampBudget(s.reelBudget + direction * BUDGET_STEP) }
            : { minuteBudget: clampBudget(s.minuteBudget + direction * BUDGET_STEP) },
        ),
      toggleApp: (app) => set((s) => ({ trackedApps: { ...s.trackedApps, [app]: !s.trackedApps[app] } })),
      acceptAccessibilityDisclosure: () => set({ accessibilityDisclosureAccepted: true }),
      completeOnboarding: () => set({ onboardingComplete: true }),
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
        trackedApps: s.trackedApps,
        accessibilityDisclosureAccepted: s.accessibilityDisclosureAccepted,
        extraUnlocksPerDay: s.extraUnlocksPerDay,
      }),
      // Apps added in later versions get their default on/off state.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          ...saved,
          trackedApps: { ...defaultTrackedApps, ...saved.trackedApps },
        };
      },
    },
  ),
);
