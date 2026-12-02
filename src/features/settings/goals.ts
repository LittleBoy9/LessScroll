import type { IconName } from '@/components/ui';
import type { ColorToken } from '@/theme';

/** What the person wants more time for. Pause cards suggest swaps from these later. */
export const goalCatalog = [
  { id: 'reading', title: 'Reading', subtitle: 'Pages, not reels', icon: 'book', tint: 'peach' },
  { id: 'sleep', title: 'Better sleep', subtitle: 'No reels in bed', icon: 'moon', tint: 'lilac' },
  { id: 'study', title: 'Study & focus', subtitle: 'Exams, skills, work', icon: 'study', tint: 'mintText' },
  { id: 'fitness', title: 'Moving more', subtitle: 'Walks, stretches', icon: 'fitness', tint: 'butter' },
  { id: 'people', title: 'Family & friends', subtitle: 'Real conversations', icon: 'people', tint: 'rose' },
  { id: 'make', title: 'Making things', subtitle: 'Draw, write, build', icon: 'pencil', tint: 'sky' },
] as const satisfies readonly {
  id: string;
  title: string;
  subtitle: string;
  icon: IconName;
  tint: ColorToken;
}[];

export type GoalId = (typeof goalCatalog)[number]['id'];
