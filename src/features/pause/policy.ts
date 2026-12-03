/** How much one unlock adds: reels, or minutes when the budget is in minutes. */
export const UNLOCK_AMOUNT = 5;

/** Each unlock today waits longer than the last, so tapping through stops being automatic. */
const WAIT_SECONDS = [20, 40, 60];

/** `index` is 0 for the first unlock of the day. */
export function unlockWaitSeconds(index: number): number {
  return WAIT_SECONDS[Math.min(index, WAIT_SECONDS.length - 1)];
}

/** From the second unlock on, the person types or picks why. */
export function unlockNeedsReason(index: number): boolean {
  return index >= 1;
}

export const unlockReasons = ['Just bored', 'Waiting for something', 'Putting off a task', 'Winding down'] as const;
