/**
 * How far the view is from a nebula, on the ruler every view in space has (`ui/viewRuler.ts`).
 * The model has units of its own: its front view lies over the telescope's picture, whose width is
 * known, so one unit is the same share of that width in light-years.
 */

import { KM_PER_MLY } from '../../globe/galaxyProjection';
import type { TrackScale } from '../../ui/railScale';
import { evenTrack, viewRuler, type ViewRuler } from '../../ui/viewRuler';
import type { Nebula } from './catalogue';
import { frames } from './fieldStars';
import { CLOSE, distance } from './focus';

/** The camera's nearest and farthest orbits; past the farthest is the way back to the map. */
export const NEAREST = 0.09;
export const FARTHEST = distance * 1.8;

/** What fills the opening view, by name. */
const WHOLE: Readonly<Record<Nebula['id'], readonly [label: string, title: string]>> = {
  carina: ['Whole bubble', 'The bubble of gas round the young stars of NGC 3324'],
  pillars: ['All the Pillars', 'All four Pillars of Creation'],
  lagoon: ['The Hourglass', 'The Hourglass, at the heart of the Lagoon Nebula'],
  hh47: ['Whole jet', 'The jet from end to end'],
  sn1987a: ['All the rings', 'The bright ring and the two faint ones'],
};

/** Light-years in one of the model's units. */
export function lightYearsPerUnit({ id, width }: Pick<Nebula, 'id' | 'width'>): number {
  return width * frames[id].z;
}

/** A close look, as near as a tapped name takes the camera, and the whole of what is modelled. */
export function nebulaScale(id: Nebula['id']): TrackScale {
  const [label, title] = WHOLE[id];
  return evenTrack(NEAREST, FARTHEST, [
    { distance: CLOSE, label: 'Close up', title: 'As near as tapping a name takes you' },
    { distance, label, title },
  ]);
}

/**
 * `field` is the picture it stands beside. The camera turns round the middle of the view, which a
 * tapped name moves to what it names: that is what the distance is from.
 */
export function nebulaRuler(
  item: Nebula,
  field: HTMLElement,
  go: (distance: number, transition: 'glide' | 'instant') => void,
): ViewRuler {
  const kilometres = (lightYearsPerUnit(item) * KM_PER_MLY) / 1e6;
  return viewRuler(
    {
      scale: nebulaScale(item.id),
      kilometres: (units) => units * kilometres,
      from: 'from the middle of the view',
    },
    field,
    go,
  );
}
