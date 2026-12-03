import type { IconName } from '@/components/ui';

/** What the person wants more time for. Pause cards suggest swaps from these later. */
export const goalCatalog = [
  { id: 'reading', title: 'Reading', subtitle: 'Pages, not reels', icon: 'book' },
  { id: 'sleep', title: 'Better sleep', subtitle: 'No reels in bed', icon: 'moon' },
  { id: 'study', title: 'Study & focus', subtitle: 'Exams, skills, work', icon: 'study' },
  { id: 'fitness', title: 'Moving more', subtitle: 'Walks, stretches', icon: 'fitness' },
  { id: 'people', title: 'Family & friends', subtitle: 'Real conversations', icon: 'people' },
  { id: 'make', title: 'Making things', subtitle: 'Draw, write, build', icon: 'pencil' },
] as const satisfies readonly {
  id: string;
  title: string;
  subtitle: string;
  icon: IconName;
}[];

export type GoalId = (typeof goalCatalog)[number]['id'];
