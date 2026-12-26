/** How a clock plays on, frame by frame: at its scale's pace, slowed to be read, or waiting. */

import type { ClockScale } from '../../deepTime/clockScale';
import type { Pace } from '../../deepTime/playSpeed';
import type { Linger } from './linger';

/** What it says while it lingers at a key moment (#1267). */
export const SLOWED = 'Slowed to read';

/** What of the clock's panel playing on needs. */
interface PlayView {
  /** Where it says why play has slowed, or waits. */
  readonly slowed: HTMLElement;
  readonly linger: Linger;
}

/** Say why play has slowed, or waits; null to stop saying it. Written only when it changes. */
function slowed({ slowed: tag }: PlayView, why: string | null): void {
  if (why !== null && tag.textContent !== why) tag.textContent = why;
  if (tag.hidden !== (why === null)) tag.hidden = why === null;
}

/**
 * How far play moves from `position` in a frame `ms` after the last, at `pace`: by at most a
 * fifth of a second of play, so a hitch pauses it, never skips; at the scale's own pace there
 * (Chicxulub's slower over the approach, faster once the sky has cleared; #1187); lingering at
 * its key moments to be read, and saying so (#1267). Not at all while something `held` is on its
 * way, saying what.
 */
export function playedOn(
  view: PlayView,
  scale: ClockScale,
  [pace, ms, position]: readonly [Pace, number, number],
  held: string | null,
): number {
  if (held !== null) {
    slowed(view, held);
    return 0;
  }
  const seconds = Math.min(0.2, ms / 1000);
  const { delta, lingering } = view.linger.step(
    position,
    scale.advance(pace, seconds, position),
    seconds,
  );
  slowed(view, lingering ? SLOWED : null);
  return delta;
}
