/** What one unlock can add: reels, or minutes when the budget is in minutes. */
export const UNLOCK_AMOUNTS = [5, 10, 15] as const;
export type UnlockAmount = (typeof UNLOCK_AMOUNTS)[number];

/** The smallest unlock, shown on the pause card. */
export const UNLOCK_AMOUNT: UnlockAmount = UNLOCK_AMOUNTS[0];

/** Each unlock today waits longer than the last, so tapping through stops being automatic. */
const WAIT_SECONDS = [20, 40, 60];

/** Asking for more than the smallest unlock adds this much wait per extra 5. */
const WAIT_PER_EXTRA_FIVE = 10;

/** `index` is 0 for the first unlock of the day. */
export function unlockWaitSeconds(index: number, amount: number = UNLOCK_AMOUNT): number {
  const base = WAIT_SECONDS[Math.min(index, WAIT_SECONDS.length - 1)];
  return base + Math.max(0, Math.round((amount - UNLOCK_AMOUNT) / 5)) * WAIT_PER_EXTRA_FIVE;
}

/** From the second unlock on, the person types or picks why. */
export function unlockNeedsReason(index: number): boolean {
  return index >= 1;
}

export const unlockReasons = ['Just bored', 'Waiting for something', 'Putting off a task', 'Winding down'] as const;
