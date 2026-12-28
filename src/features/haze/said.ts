/**
 * What is said of the haze (#507): the world's, which year's map is shown, and what the map gives
 * at the place picked.
 *
 * Pure.
 */

import type { squareAt } from '../../data/degreeMaps';
import { LIMITS, type HazeWorld, type OwnMap } from '../../data/haze';
import type { HazeView } from '../../data/hazeViews';
import type { Brief } from '../../state/activeLayers';

type Spell = Pick<HazeWorld, 'first' | 'last'>;

/** The year whose map is shown in `year`: the last one after the maps end, and none before them. */
export function yearMapped({ first, last }: Spell, year: number): number | null {
  return year < first ? null : Math.min(year, last);
}

/** An optical depth, to the hundredth. */
const depth = (value: number): string => value.toFixed(2);

function yearBrief(world: HazeWorld, at: number, year: number): Brief {
  const [asia, apart] = [world.southAsia, world.difference].map(
    (curve) => curve[at - world.first] ?? 0,
  ) as [number, number];
  const stays = year > at;
  const side = (value: number, limit: number) => (value > limit ? 'past' : 'within');
  return {
    short: `South Asia ${depth(asia)}, north–south ${depth(apart)}${stays ? `, as in ${String(at)}` : ''}`,
    full: `In ${String(at)} the aerosol optical depth over South Asia was ${depth(asia)}, ${side(asia, LIMITS.southAsia)} the limit of ${String(LIMITS.southAsia)} proposed for it. The north’s was ${depth(apart)} above the south’s, ${side(apart, LIMITS.difference)} the planetary boundary of ${String(LIMITS.difference)}.${stays ? ` The record ends in ${String(at)}.` : ''}`,
  };
}

/** What is said of the year shown; nothing before the record, where the chip says so itself. */
export function hazeBrief(world: HazeWorld, view: HazeView, year: number): Brief | null {
  const at = yearMapped(world, year);
  if (at === null) return null;
  if (view === 'years') return yearBrief(world, at, year);
  const spell = `rom ${String(world.first)} to ${String(world.last)}`;
  if (view === 'average')
    return {
      short: 'haziest over eastern China and northern India',
      full: `On average f${spell} the air was haziest over eastern China and northern India. Desert dust hangs over the Sahara and Arabia, and smoke over central Africa.`,
    };
  const [clearer, hazier] = [world.clearing, world.thickening].map((share) => share.toFixed(0));
  return {
    short: `${String(clearer)}% of the Earth clearer, ${String(hazier)}% hazier`,
    full: `F${spell} the air clearly cleared over ${String(clearer)}% of the Earth, and clearly grew hazier over ${String(hazier)}%. Over the rest the change is too small or too unsteady to tell.`,
  };
}

/** Where the makers find their map too high, as it cannot follow the volcanoes' gas well. */
const TOO_HIGH = [
  { latitude: 19.5, longitude: -155.6 },
  { latitude: 19.2, longitude: -98.8 },
];
const NEAR = 3;

const COUNTS = ' It counts dust and sea salt as well as smoke and pollution.';

/** What the map gives at the place picked: a map of the site's own, or that of a year. */
export function placeWords(
  square: ReturnType<typeof squareAt>,
  { first, last }: Spell,
  map: OwnMap | number,
  place: { readonly latitude: number; readonly longitude: number },
): string {
  if (square === null) return 'The map has nothing here.';
  const { value, clear } = square;
  const spell = `rom ${String(first)} to ${String(last)}`;
  const warned = TOO_HIGH.some(
    ({ latitude, longitude }) =>
      Math.abs(place.latitude - latitude) < NEAR && Math.abs(place.longitude - longitude) < NEAR,
  )
    ? ' Its makers warn that it reads too high here, near a volcano whose gas it cannot follow well.'
    : '';
  if (map === 'change') {
    if (!clear)
      return `F${spell} the air here had hazier and clearer years, but no clear change.${warned}`;
    return `F${spell} the air here grew ${value < 0 ? 'clearer' : 'hazier'}: its aerosol optical depth ${value < 0 ? 'fell' : 'rose'} by about ${depth(Math.abs(value))} in ten years.${COUNTS}${warned}`;
  }
  const when = map === 'average' ? `On average f${spell}` : `In ${String(map)}`;
  // An optical depth is how many times over a beam from overhead is cut to 1/e of itself.
  const lost = ((1 - Math.exp(-value)) * 100).toFixed(0);
  return `${when} the aerosol optical depth here was ${depth(value)}: haze that takes ${lost}% out of a straight beam of green light from overhead.${COUNTS}${warned}`;
}
