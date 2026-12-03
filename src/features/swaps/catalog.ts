import type { IconName } from '@/components/ui';
import type { ColorToken } from '@/theme';

export type SwapCategory = 'Body' | 'Mind' | 'People' | 'Learn';

export type Swap = {
  id: string;
  title: string;
  minutes: number;
  category: SwapCategory;
  icon: IconName;
  steps: string[];
};

export const categoryTint: Record<SwapCategory, { tint: ColorToken; soft: ColorToken }> = {
  Body: { tint: 'butter', soft: 'butterSoft' },
  Mind: { tint: 'lilac', soft: 'lilacSoft' },
  People: { tint: 'rose', soft: 'roseSoft' },
  Learn: { tint: 'mintText', soft: 'mintSoft' },
};

/** Two-minute alternatives offered when the thumb wants reels. */
export const swapCatalog: Swap[] = [
  {
    id: 'stretch',
    title: 'Stretch neck and shoulders',
    minutes: 2,
    category: 'Body',
    icon: 'fitness',
    steps: [
      'Sit or stand tall and drop your shoulders.',
      'Tilt your right ear towards your shoulder. Hold for five slow breaths.',
      'Switch sides.',
      'Roll your shoulders back ten times.',
    ],
  },
  {
    id: 'breathe',
    title: 'Box breathing',
    minutes: 1,
    category: 'Mind',
    icon: 'wind',
    steps: ['Breathe in for four counts.', 'Hold for four.', 'Breathe out for four.', 'Hold for four. Repeat.'],
  },
  {
    id: 'text',
    title: 'Text someone you miss',
    minutes: 2,
    category: 'People',
    icon: 'message',
    steps: [
      "Think of one person you haven't talked to this week.",
      'Send them one line. No reply needed.',
    ],
  },
  {
    id: 'word',
    title: 'Learn one new word',
    minutes: 1,
    category: 'Learn',
    icon: 'book',
    steps: ['Open any book or dictionary.', "Find a word you don't know.", 'Say a sentence with it out loud.'],
  },
  {
    id: 'walk',
    title: 'Walk around the block',
    minutes: 5,
    category: 'Body',
    icon: 'walk',
    steps: ['Leave the phone on silent.', 'Walk at an easy pace and notice three things you hadn’t before.'],
  },
  {
    id: 'journal',
    title: 'Write one journal line',
    minutes: 2,
    category: 'Mind',
    icon: 'pencil',
    steps: ['Write one sentence about how today feels.', 'Then one thing you are looking forward to.'],
  },
  {
    id: 'call',
    title: 'Call home',
    minutes: 5,
    category: 'People',
    icon: 'phone',
    steps: ['Call someone at home or in your family.', 'Ask them one question about their day.'],
  },
  {
    id: 'water',
    title: 'Drink a glass of water',
    minutes: 1,
    category: 'Body',
    icon: 'water',
    steps: ['Get up and pour a glass of water.', 'Drink it slowly, away from the screen.'],
  },
];

export function swapById(id: string | undefined): Swap | undefined {
  return swapCatalog.find((s) => s.id === id);
}
