/**
 * Ice and snow on the globe (#529): the ground with permafrost painted on it; a disc for each
 * region of glaciers, its area the ice lost; and a dot for each borehole. Discs and dots open a
 * card when tapped. Each stays on its place, shown there or, where there is no room, not at all
 * until the reader comes closer. The marks are made once; a year's change only resizes the discs.
 */

import {
  boreholesIn,
  glacierYear,
  groundPeriod,
  groundPixels,
  type GlacierPlace,
  type IcePlaces,
} from '../../data/icePlaces';
import {
  HISTORY_PAINT_ORDER,
  SURFACE_PRIORITY,
  type LayerFactory,
  type LayerHost,
} from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { changed, trendOf } from './placeCards';
import './places.css';

/** The widest disc, in pixels: the most ice any region has lost; less where the globe is small. */
const WIDEST = 58;
const WIDEST_ON_A_PHONE = 32;
const PHONE = 600;
/** Every region's mark is at least this wide, to be seen and tapped. */
const NARROWEST = 12;
/** A borehole's dot, in pixels, as `places.css` draws it. */
const DOT = 10;
/** Regions that lost this much, Gt, are named on the globe. */
const NAMED = 300;

/** A disc's width for a mass of ice: its area follows the mass. */
function discWidth(gt: number, most: number, widest: number): number {
  return Math.sqrt(Math.abs(gt) / most) * widest;
}

interface GlacierMark {
  readonly place: GlacierPlace;
  readonly root: HTMLButtonElement;
  readonly width: number;
}

function glacierMark(place: GlacierPlace, size: (gt: number) => number): GlacierMark {
  const { id, label } = place.region;
  const lost = place.mass.at(-1) ?? 0;
  const widest = Math.max(NARROWEST, ...place.mass.map(size));
  const root = element('button', {
    type: 'button',
    class: 'empire-label glacier-mark',
    'data-pick': `frozen:glacier-${id}`,
  });
  root.style.setProperty('--size', `${widest.toFixed(1)}px`);
  root.append(element('span', { class: 'glacier-disc' }));
  if (-lost >= NAMED) root.append(element('span', { class: 'glacier-name' }, label));
  return { place, root, width: widest };
}

/** Marks of one kind: each kind's pins are replaced together, so each has an element of its own. */
function marksLayer(host: LayerHost, name: string): HTMLElement {
  const layer = element('div', { class: `empire-labels ${name}`, 'data-testid': name });
  host.container.append(layer);
  host.pickable(layer);
  return layer;
}

/** The glaciers' discs, sized for each year shown; null takes them away. */
function glacierDiscs(
  host: LayerHost,
  layer: HTMLElement,
): (places: IcePlaces | null, year: number) => void {
  const pins = host.surfaceLabels(SURFACE_PRIORITY.glaciers, layer);
  let marks: readonly GlacierMark[] | null = null;
  return (places, shown) => {
    const year = places === null ? null : glacierYear(places, shown);
    if (places === null || year === null) {
      if (marks !== null) pins.show(null);
      marks = null;
      return;
    }
    const most = Math.max(...places.glaciers.flatMap(({ mass }) => mass.map(Math.abs)));
    const widest = host.container.clientWidth <= PHONE ? WIDEST_ON_A_PHONE : WIDEST;
    const size = (gt: number): number => discWidth(gt, most, widest);
    const fresh = marks === null;
    // The most ice lost first, so it has room first.
    marks ??= places.glaciers
      .map((place) => glacierMark(place, size))
      .sort((a, b) => b.width - a.width);
    for (const { place, root, width } of marks) {
      const gt = place.mass[place.region.calendar.years.indexOf(year)] ?? 0;
      root.style.setProperty('--disc', `${Math.min(size(gt), width).toFixed(1)}px`);
      root.classList.toggle('is-gained', gt > 0);
      root.setAttribute(
        'aria-label',
        `Glaciers of ${place.region.label}: ${changed(gt)} from 2000 to ${String(year)}`,
      );
    }
    if (fresh)
      pins.show(
        marks.map(({ place, root, width }) => ({
          element: root,
          point: place.point,
          anchor: width / 2,
        })),
      );
  };
}

/** The boreholes' dots, coloured by which way the ground's temperature went. */
function boreholeDots(host: LayerHost, layer: HTMLElement): (places: IcePlaces | null) => void {
  const pins = host.surfaceLabels(SURFACE_PRIORITY.boreholes, layer);
  let on = false;
  return (places) => {
    if ((places !== null) === on) return;
    on = places !== null;
    pins.show(
      places?.boreholes.map((site) => {
        const trend = trendOf(site);
        const dot = element('button', {
          type: 'button',
          class: `empire-label borehole-mark is-${trend}`,
          'data-pick': `frozen:borehole-${site.id}`,
          'aria-label': `Borehole ${site.name}: ${trend === 'unknown' ? 'no trend' : trend}`,
        });
        return {
          element: dot,
          point: { latitude: site.lat, longitude: site.lon },
          anchor: DOT / 2,
        };
      }) ?? null,
    );
  };
}

/** The ground with permafrost, painted for one of its two periods; null takes it away. */
function frozenGround(host: LayerHost): (places: IcePlaces | null, period: 0 | 1 | null) => void {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.frozenGround);
  let painted: 0 | 1 | null = null;
  return (places, period) => {
    if (period === painted) return;
    painted = period;
    if (places === null || period === null) {
      slot.show(null);
      return;
    }
    const { width, height, data } = groundPixels(places.ground, period);
    const map = document.createElement('canvas');
    map.width = width;
    map.height = height;
    const context = map.getContext('2d');
    const image = context?.createImageData(width, height);
    if (image === undefined) return;
    image.data.set(data);
    context?.putImageData(image, 0, 0);
    slot.show((canvas) => {
      canvas.getContext('2d')?.drawImage(map, 0, 0, canvas.width, canvas.height);
    });
  };
}

/** What is known where, in the year shown; null takes it all away. */
export const icePlacesLayer: LayerFactory<
  {
    readonly places: IcePlaces;
    readonly year: number;
  } | null
> = (host) => {
  // The regions' names go over the dots.
  const boreholes = boreholeDots(host, marksLayer(host, 'borehole-marks'));
  const glaciers = glacierDiscs(host, marksLayer(host, 'glacier-marks'));
  const ground = frozenGround(host);
  return {
    update(shown) {
      const places = shown?.places ?? null;
      const year = shown?.year ?? 0;
      const period = places === null ? null : groundPeriod(places, year);
      glaciers(places, year);
      boreholes(places !== null && boreholesIn(places, year) ? places : null);
      ground(places, period);
      host.container.dataset['frozenGround'] =
        places === null || period === null ? 'off' : places.ground.periods[period];
    },
  };
};
