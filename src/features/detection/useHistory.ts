import { ReelGuard, type TodayStats } from '@modules/reel-guard';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { localDate } from '@/features/pause/store';

export type DayRow = {
  date: string;
  /** Short weekday label, e.g. "M". */
  label: string;
  reels: number;
  minutes: number;
  pauses: number;
  unlocks: number;
  reelsByHour: number[];
};

function emptyDay(date: string): TodayStats {
  return {
    date,
    reels: 0,
    shortVideoMs: 0,
    reelsByPackage: {},
    msByPackage: {},
    extra: 0,
    unlocks: 0,
    pauses: 0,
    reelsByHour: Array(24).fill(0),
    appMsByPackage: {},
    appExtraByPackage: {},
  };
}

/** The last `days` days, oldest first, ending today. Missing days are zero. */
export function buildDays(history: Record<string, TodayStats>, days: number, end = new Date()): DayRow[] {
  const rows: DayRow[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
    const date = localDate(d);
    const s = history[date] ?? emptyDay(date);
    rows.push({
      date,
      label: d.toLocaleDateString('en-IN', { weekday: 'narrow' }),
      reels: s.reels,
      minutes: Math.floor(s.shortVideoMs / 60000),
      pauses: s.pauses ?? 0,
      unlocks: s.unlocks ?? 0,
      reelsByHour: s.reelsByHour?.length === 24 ? s.reelsByHour : Array(24).fill(0),
    });
  }
  return rows;
}

/** Recent days from the native counter, refreshed whenever the screen comes into focus. */
export function useHistory(days: number): DayRow[] {
  const [history, setHistory] = useState<Record<string, TodayStats>>(() => ReelGuard?.getHistory() ?? {});

  useFocusEffect(
    useCallback(() => {
      if (ReelGuard) setHistory(ReelGuard.getHistory());
    }, []),
  );

  return buildDays(history, days);
}
