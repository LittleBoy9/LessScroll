import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { deviceStorage } from '@/lib/storage';

export type UnlockEntry = {
  /** Local date, yyyy-MM-dd. */
  date: string;
  /** Epoch milliseconds. */
  at: number;
  packageName: string;
  reason: string | null;
};

type PauseState = {
  unlocks: UnlockEntry[];
  logUnlock: (entry: Omit<UnlockEntry, 'date' | 'at'>) => void;
};

const MAX_ENTRIES = 300;

export function localDate(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Why and when the person unlocked extra reels. Used for the reflection prompts and Insights. */
export const usePauseLog = create<PauseState>()(
  persist(
    (set) => ({
      unlocks: [],
      logUnlock: (entry) =>
        set((s) => ({
          unlocks: [...s.unlocks, { ...entry, date: localDate(), at: Date.now() }].slice(-MAX_ENTRIES),
        })),
    }),
    {
      name: 'lessscroll.pause',
      version: 1,
      storage: createJSONStorage(() => deviceStorage),
      partialize: (s) => ({ unlocks: s.unlocks }),
    },
  ),
);
