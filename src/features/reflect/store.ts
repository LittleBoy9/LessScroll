import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { localDate } from '@/features/pause/store';
import { deviceStorage } from '@/lib/storage';

/** 0 = drained … 4 = calm. */
export type Mood = 0 | 1 | 2 | 3 | 4;

export const moodLabels = ['Drained', 'Meh', 'Okay', 'Good', 'Calm'] as const;

export type CheckIn = { date: string; mood: Mood; note: string };

type ReflectState = {
  checkIns: CheckIn[];
  /** One check-in per day; saving again replaces today's. */
  saveCheckIn: (mood: Mood, note: string) => void;
};

export const useReflect = create<ReflectState>()(
  persist(
    (set) => ({
      checkIns: [],
      saveCheckIn: (mood, note) =>
        set((s) => {
          const date = localDate();
          return {
            checkIns: [...s.checkIns.filter((c) => c.date !== date), { date, mood, note: note.trim() }].slice(-400),
          };
        }),
    }),
    {
      name: 'lessscroll.reflect',
      version: 1,
      storage: createJSONStorage(() => deviceStorage),
      partialize: (s) => ({ checkIns: s.checkIns }),
    },
  ),
);
