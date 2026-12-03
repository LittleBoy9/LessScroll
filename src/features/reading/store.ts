import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { localDate } from '@/features/pause/store';
import { deviceStorage } from '@/lib/storage';

export type Book = {
  title: string;
  author: string;
  totalPages: number;
  currentPage: number;
};

export type ReadingSession = {
  date: string;
  pages: number;
  seconds: number;
};

type ReadingState = {
  book: Book | null;
  sessions: ReadingSession[];
  setBook: (book: Book) => void;
  /** Records a session and moves the bookmark forward. */
  logSession: (pages: number, seconds: number) => void;
};

/** The book the person is reading now, and their reading sessions. Physical or e-book; we only track pages. */
export const useReading = create<ReadingState>()(
  persist(
    (set) => ({
      book: null,
      sessions: [],
      setBook: (book) => set({ book }),
      logSession: (pages, seconds) =>
        set((s) => ({
          sessions: pages > 0 || seconds >= 60 ? [...s.sessions, { date: localDate(), pages, seconds }].slice(-500) : s.sessions,
          book: s.book
            ? { ...s.book, currentPage: Math.min(s.book.totalPages, s.book.currentPage + pages) }
            : s.book,
        })),
    }),
    {
      name: 'lessscroll.reading',
      version: 1,
      storage: createJSONStorage(() => deviceStorage),
      partialize: (s) => ({ book: s.book, sessions: s.sessions }),
    },
  ),
);

/** Pages read today across sessions. */
export function pagesReadToday(sessions: ReadingSession[]): number {
  const today = localDate();
  return sessions.filter((s) => s.date === today).reduce((sum, s) => sum + s.pages, 0);
}
