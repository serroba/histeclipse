/** What is told of a ray of light at each moment of its way to us (`lightStory.ts`). Pure. */

import { TODAY, expansionAt } from '../../../astro/expansion';
import { formatCosmicAge, LIGHT_PACE } from '../../../deepTime/cosmicTime';
import { left, type LightMoment, type LightSource, type Spacing } from './lightAt';

/** Below this age, Gyr, all there is in the view was packed into a few pixels of it. */
const PACKED = 0.2;
/** How far out the surveys' galaxies reach, Gly today: light nearer than that passes some lit. */
const SURVEYED = { from: 0.5, to: 22 };

/** A distance in words: "2.2 billion light-years", "42 million light-years". */
function away(gly: number): string {
  return gly < 1
    ? `${String(Math.round(gly * 1000))} million light-years`
    : `${gly.toFixed(1)} billion light-years`;
}

/** A distance as the list gives it, in billions of light-years. */
export function listed(gly: number | null): string {
  if (gly === null) return 'not left yet';
  return gly === 0 ? 'here' : gly.toFixed(gly < 0.1 ? 3 : 1);
}

/** What the galaxies lit up have to do with it, where `observed` lights any. */
function lit({ among }: LightMoment, observed: boolean): string {
  return !observed || among === null || among > SURVEYED.to || among < SURVEYED.from
    ? ''
    : ' The galaxies lit up are as far off as it is now: we see them as they were then.';
}

/** What is happening to the light from `source` at `now`; `observed`, with the galaxies lit as we
 * observe them. */
export function momentWords(
  source: LightSource,
  now: LightMoment,
  spacing: Spacing,
  observed: boolean,
): string {
  const { ageGyr } = now;
  if (ageGyr >= TODAY)
    return `It gets here today, after ${(TODAY - source.ageGyr).toFixed(1)} billion years on the way. Space stretched all the while, so the place it left is now about ${away(source.comovingGly)} off.`;
  if (now.light === null)
    return 'This light has not left yet. The diamond marks the place it will leave. What shines there may not have formed.';
  if (ageGyr <= source.ageGyr * 1.03)
    return `It sets out ${formatCosmicAge(source.ageGyr)} after the Big Bang, from a place then only ${away(source.comovingGly * expansionAt(source.ageGyr).scale)} from here.`;
  if (spacing === 'today')
    return `Here space is held at today’s spacing. The squares stay put, and the light crosses them to us.${lit(now, observed)}`;
  if (ageGyr < PACKED)
    return `The places we can see today all lay within ${away(now.oldest)} of here. Today’s spacing tells them apart.`;
  return now.losing
    ? `It heads for us, yet gets farther away: space stretches faster than light can cross it.${lit(now, observed)}`
    : `It gains on the stretching of space now, and comes nearer.${lit(now, observed)}`;
}

/** How fast the clock runs with it. */
export const PACE_WORDS = `Play the clock to move it on, ${String(LIGHT_PACE * 1000)} million years a second.`;

/** What distances are on show. */
export function scaleWords(ageGyr: number, spacing: Spacing): string {
  if (ageGyr >= TODAY) return 'From here today, in billions of light-years';
  return spacing === 'today'
    ? 'From here on today’s spacing, in billions of light-years'
    : 'From here then, in billions of light-years';
}

/** When it left, for the button that goes there. */
export function whenLeft(source: LightSource | null): string {
  return source === null ? 'When it left' : `When it left: ${formatCosmicAge(source.ageGyr)}`;
}

/** Whether the clock is at the moment the light from `source` left. */
export function leaving(source: LightSource, ageGyr: number): boolean {
  return left(source, ageGyr) && ageGyr <= source.ageGyr * 1.001;
}
