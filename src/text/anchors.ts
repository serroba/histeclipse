/**
 * Anchors in words and as links (#391, #392): where and when one is, and the view it opens from
 * the one the reader has.
 */

import { MOON_NAMES } from '../globe/moonLook';
import { PLANET_NAMES } from '../globe/planetLook';
import { astronomicalYear, formatYear } from '../time/year';
import type { Anchor } from './passages';
import { backFromAhead } from '../state/yearsAhead';

const BODY_NAMES: Readonly<Record<string, string>> = {
  earth: 'Earth',
  moon: 'the Moon',
  sun: 'the Sun',
  ...PLANET_NAMES,
  ...MOON_NAMES,
};

/** A latitude and longitude in words: "35.6°N 35.8°E". */
function place([lat, lon]: readonly [number, number]): string {
  const ns = lat < 0 ? 'S' : 'N';
  const ew = lon < 0 ? 'W' : 'E';
  return `${Math.abs(lat).toFixed(1)}°${ns} ${Math.abs(lon).toFixed(1)}°${ew}`;
}

/** Where and when an anchor is, in words: "Earth · 35.6°N 35.8°E · 1223 BCE". */
export function anchorLabel(anchor: Anchor): string {
  const body = BODY_NAMES[anchor.body] ?? anchor.body;
  const where = anchor.at === undefined ? [] : [place(anchor.at)];
  const [from, to] = anchor.when ?? [];
  const when =
    from === undefined || to === undefined
      ? []
      : [
          from === to
            ? formatYear(astronomicalYear(from))
            : `${formatYear(astronomicalYear(from))} – ${formatYear(astronomicalYear(to))}`,
        ];
  const said = [body.charAt(0).toUpperCase() + body.slice(1), ...where, ...when].join(' · ');
  return anchor.label === undefined ? said : `${anchor.label} · ${said}`;
}

/** What the reader is looking at stays; where they look, and what is open, the anchor says. */
const PLACED = [
  'outflow',
  'flare',
  'investigation',
  'mode',
  'focus',
  'cam',
  'view',
  'loc',
  'look',
  'sel',
  // The mission followed (#712): another passage's place leaves it.
  'mission',
  // The destination arrived from (#726): another anchor's view is not that destination's.
  'explore',
  'energyChapter',
  // The wave shown passing (#829): it is a place of its own.
  'wave',
  'chapter',
  // A layer's list (#850): another anchor's view is not that list.
  'list',
  'ma',
  'scale',
  'why',
  'craters',
  'lineages',
  'light',
  'borders',
];

/**
 * The link an anchor opens from the view the reader has: the reader's view less where it looks
 * and what it has open, with the anchor's laid over it; the anchor's layers added to theirs.
 */
export function anchorQuery(anchor: Anchor, current: string): string {
  const params = new URLSearchParams(current);
  const anchored = new URLSearchParams(anchor.view);
  // A destination in the past must not open in the years ahead because the reader came from
  // Climate futures (#2182): without a moment of its own it opens today. A link to Climate
  // futures adds the layer back below, and opens in the years ahead again.
  const currentLayers = params.get('layers')?.split(',');
  if (currentLayers?.includes('futures') === true) {
    params.set('layers', currentLayers.filter((layer) => layer !== 'futures').join(','));
    backFromAhead(params);
  }
  for (const key of PLACED) params.delete(key);
  // A moment of the anchor's own replaces the reader's, and its calendar with it, and the bar's
  // window the reader had (#749): it framed their moment, not this one.
  if (anchored.has('t') || anchored.has('ma')) {
    for (const key of ['t', 'cal', 'dw', 'yw']) params.delete(key);
  }
  for (const [key, value] of anchored) {
    if (key === 'layers') {
      const layers = new Set([...(params.get('layers') ?? '').split(','), ...value.split(',')]);
      layers.delete('');
      params.set('layers', [...layers].join(','));
    } else {
      params.set(key, value);
    }
  }
  return params.toString().replaceAll('%2C', ',').replaceAll('%3A', ':');
}
