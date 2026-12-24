/**
 * Ancient genomes near the year shown (AADR), in historical time: a count to tap in each region,
 * `genome:<cell>` when picked; and in the region gone in to (#2209) its places one by one,
 * `genome:place-<place>`, each a dot with its name beside it where there is room. A layer on the
 * globe's host (#379): `globe.addLayer(genomeLayer)`.
 */

import type { GenomeCell } from '../../data/ancientGenomes';
import { SURFACE_PRIORITY, type LayerFactory, type SurfacePin } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import type { GenomePlace } from './places';
import { peopleCount } from './words';

/** Regions with this many genomes or fewer are a small dot, without a number. */
const FEW_GENOMES = 2;
/** A place's name starts this far right of its dot's edge, pixels. */
const NAME_GAP = 5;

export interface GenomesDrawn {
  /** The regions counted, but the one gone in to. */
  readonly cells: readonly GenomeCell[];
  /** The places of the region gone in to; none while in no region. */
  readonly places: readonly GenomePlace[];
}

/** A count to tap: bigger for more people, gently, from 18 to 44 pixels; one or two, a dot. */
function countPin(count: number, pick: string, label: string, few: number): [HTMLElement, number] {
  const small = count <= few;
  const pin = element(
    'button',
    {
      type: 'button',
      class: `empire-label genome-cell${small ? ' is-few' : ''}`,
      'aria-label': label,
      title: label,
      'data-pick': pick,
    },
    // One or two make a small dot, without a number: many of them together crowded out the
    // states' names (#163). The count is still in its label.
    ...(small ? [] : [String(count)]),
  );
  const size = small ? 10 : Math.round(Math.min(44, 18 + 4 * Math.sqrt(count)));
  pin.style.width = `${String(size)}px`;
  pin.style.height = `${String(size)}px`;
  return [pin, size];
}

function regionPin(cell: GenomeCell): SurfacePin {
  const label = `${peopleCount(cell.count)} whose DNA has been read: see where`;
  const [pin] = countPin(cell.count, `genome:${String(cell.cell)}`, label, FEW_GENOMES);
  return { element: pin, point: cell };
}

function placePins(places: readonly GenomePlace[]): SurfacePin[] {
  const pins = places.map((place) => {
    const count = place.rows.length;
    const label = `${place.name}: ${peopleCount(count)}`;
    const [pin, size] = countPin(count, `genome:place-${String(place.place)}`, label, 1);
    pin.classList.add('is-place');
    // Its name is a pin of its own: with no room for it, the dot still shows.
    const name = element(
      'span',
      { class: 'empire-label genome-place-name', 'aria-hidden': 'true' },
      place.name.split(', ')[0] ?? place.name,
    );
    return {
      dot: { element: pin, point: place },
      name: { element: name, point: place, anchor: -(size / 2 + NAME_GAP) },
    };
  });
  // Every dot claims its room before any name.
  return [...pins.map((pin) => pin.dot), ...pins.map((pin) => pin.name)];
}

export const genomeLayer: LayerFactory<GenomesDrawn | null> = (host) => {
  const layer = element('div', { class: 'empire-labels genome-cells' });
  host.container.append(layer);
  host.pickable(layer);
  const pins = host.surfaceLabels(SURFACE_PRIORITY.genomes, layer);
  let shownKey = '';

  return {
    update(drawn) {
      const key =
        drawn === null
          ? 'off'
          : [
              ...drawn.places.map(({ place, rows }) => `${String(place)}=${String(rows.length)}`),
              ...drawn.cells.map(({ cell, count }) => `${String(cell)}:${String(count)}`),
            ].join(' ');
      if (key === shownKey) return;
      shownKey = key;
      pins.show(drawn && [...placePins(drawn.places), ...drawn.cells.map(regionPin)]);
      const { dataset } = host.container;
      dataset['genomes'] = drawn === null ? 'off' : String(drawn.cells.length);
      dataset['genomePlaces'] = String(drawn?.places.length ?? 0);
    },
  };
};
