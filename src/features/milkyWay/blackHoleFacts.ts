/**
 * What is said of the Milky Way's weighed black holes (`data/blackHoles.ts`): each kind in words
 * and colour, a mass and a distance as measured, and the card a black hole opens.
 *
 * Pure: no DOM.
 */

import { LY_PER_KPC } from '../../astro/milkyWay';
import type { BlackHole, BlackHoleKind, Measured } from '../../data/blackHoles';
import { citeHref } from '../../sources/cite';
import { SOURCES, type SourceId } from '../../sources/registry';
import type { MarkerCardContent } from '../../ui/markerCard';

/** Each kind: its name, what it means, and the colour of its rings. */
export const BLACK_HOLE_KINDS: Readonly<
  Record<BlackHoleKind, { readonly label: string; readonly means: string; readonly colour: string }>
> = {
  quiet: {
    label: 'Quiet, with a star',
    means: 'It takes in no gas, so it gives off no X-rays. Its pull on its star gave it away.',
    colour: '#59d8ff',
  },
  xray: {
    label: 'Feeding, seen in X-rays',
    means: 'It pulls gas from its star. The gas glows in X-rays as it falls in.',
    colour: '#ff9350',
  },
  lone: {
    label: 'Alone in space',
    means: 'Nothing goes round it. It bent the light of a star far behind it as it passed.',
    colour: '#ff8df0',
  },
};

/** Light-years, to the nearest 1 below 1,000, 10 below 10,000 and 100 above. */
function ly(kpc: number): string {
  const all = kpc * LY_PER_KPC;
  const step = all < 1000 ? 1 : all < 10_000 ? 10 : 100;
  return (Math.round(all / step) * step).toLocaleString('en');
}

/** A measurement in words, each value written by `write`. */
function measured({ best, low, high }: Measured, write: (value: number) => string): string {
  if (best !== undefined) {
    const range =
      low !== undefined && high !== undefined ? ` (${write(low)} to ${write(high)})` : '';
    return `about ${write(best)}${range}`;
  }
  if (low !== undefined && high !== undefined) return `${write(low)} to ${write(high)}`;
  return low !== undefined ? `at least ${write(low)}` : `at most ${write(high ?? 0)}`;
}

/** One value, for a list: "8.9", "≥ 7.7", "2–15". */
function brief({ best, low, high }: Measured, write: (value: number) => string): string {
  if (best !== undefined) return write(best);
  if (low !== undefined && high !== undefined) return `${write(low)}–${write(high)}`;
  return low !== undefined ? `≥ ${write(low)}` : `≤ ${write(high ?? 0)}`;
}

const suns = (value: number) => String(Number(value.toFixed(1)));

export const briefMass = (hole: BlackHole): string => `${brief(hole.suns, suns)} Suns`;
export const briefDistance = (hole: BlackHole): string => `${brief(hole.kpc, ly)} light-years`;

function period(days: number): string {
  if (days < 2) return `${String(Number((days * 24).toFixed(0)))} hours`;
  if (days < 1000) return `${String(Number(days.toPrecision(3)))} days`;
  return `${String(Number((days / 365.25).toPrecision(2)))} years`;
}

function what({ kind, partner, periodDays }: BlackHole): string {
  const { label, means } = BLACK_HOLE_KINDS[kind];
  const star = partner ?? 'a star';
  const round =
    periodDays === null
      ? ''
      : ` ${star.charAt(0).toUpperCase()}${star.slice(1)} goes round it every ${period(periodDays)}.`;
  return `${label}. ${means}${round}`;
}

function sourceLink(id: string): MarkerCardContent['links'] {
  const href = citeHref(id);
  return href === null ? [] : [{ label: SOURCES[id as SourceId].name, href }];
}

/** The card of one of them, but for the steps it offers. */
export function blackHoleFacts(hole: BlackHole): Omit<MarkerCardContent, 'related'> {
  return {
    title: hole.name,
    facts: [
      ['What', what(hole)],
      ['How heavy', `${sentence(measured(hole.suns, suns))} times the Sun’s mass.`],
      ['How far', `${sentence(measured(hole.kpc, ly))} light-years from the Sun.`],
      ...(hole.also === undefined ? [] : [['Also called', hole.also.join(' · ')] as const]),
    ],
    links: hole.sources.flatMap(sourceLink),
    ...(hole.note === undefined ? {} : { note: hole.note }),
  };
}

function sentence(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}
