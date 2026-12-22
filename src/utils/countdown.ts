/**
 * One clock for the auto-lock countdown. The service answers about once a second, in whole seconds and
 * not at an even pace, so its answers only set the deadline; the number, the hand and the tick all
 * follow this clock and move at the same instant.
 */

/** The answers are rounded to whole seconds, so a difference below this is rounding, not a change. */
const DRIFT_MS = 1100;

/** The deadline after an answer of `seconds` left at `now`: kept while it agrees with the answer. */
export function alignDeadline(deadline: number | null, now: number, seconds: number): number {
  // The real moment lies up to one second before the rounded one; the middle is the best guess.
  const answer = now + seconds * 1000 - (seconds > 0 ? 500 : 0);
  return deadline !== null && Math.abs(answer - deadline) < DRIFT_MS ? deadline : answer;
}

/** The second to show at `now`, and the moment the next one starts (null once the time is up). */
export function beatAt(deadline: number, now: number): { second: number; nextAt: number | null } {
  // A timer can fire a few milliseconds early; that already belongs to the next second.
  const second = Math.max(0, Math.ceil((deadline - now - 8) / 1000));
  return { second, nextAt: second > 0 ? deadline - (second - 1) * 1000 : null };
}
