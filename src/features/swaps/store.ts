import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { localDate } from '@/features/pause/store';
import { deviceStorage } from '@/lib/storage';

export type SwapDone = { date: string; swapId: string };

type SwapsState = {
  done: SwapDone[];
  logSwap: (swapId: string) => void;
};

export const useSwaps = create<SwapsState>()(
  persist(
    (set) => ({
      done: [],
      logSwap: (swapId) => set((s) => ({ done: [...s.done, { date: localDate(), swapId }].slice(-500) })),
    }),
    {
      name: 'lessscroll.swaps',
      version: 1,
      storage: createJSONStorage(() => deviceStorage),
      partialize: (s) => ({ done: s.done }),
    },
  ),
);
