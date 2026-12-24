// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { genomeLayer } from './genomeLayer';
import type { GenomePlace } from './places';

const cell = (id: number, count: number) => ({ cell: id, count, latitude: 47, longitude: 21 });
const place = (id: number, name: string, people: number): GenomePlace => ({
  place: id,
  name,
  latitude: 46.5,
  longitude: 20.5,
  rows: Array.from({ length: people }, (_, row) => row),
});

function mounted() {
  const container = document.createElement('div');
  const shown: (readonly SurfacePin[] | null)[] = [];
  const host = {
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => {
        shown.push(pins);
      },
    }),
  } as unknown as LayerHost;
  return { layer: genomeLayer(host), container, shown };
}

describe('the genomes on the globe', () => {
  it('Given regions, Then each is a count to tap, and one or two people a dot that still says so', () => {
    const { layer, container, shown } = mounted();
    layer.update({ cells: [cell(7, 40), cell(8, 1)], places: [] });
    const [many, one] = (shown.at(-1) ?? []).map((pin) => pin.element);
    expect(many?.textContent).toBe('40');
    expect(many?.dataset['pick']).toBe('genome:7');
    expect(one?.textContent).toBe('');
    expect(one?.getAttribute('aria-label')).toBe('1 person whose DNA has been read: see where');
    expect(container.dataset['genomes']).toBe('2');
  });

  it('Given a region gone in to, Then its places are dots, with their names after every dot (#2209)', () => {
    const { layer, container, shown } = mounted();
    layer.update({
      cells: [cell(8, 5)],
      places: [place(3, 'A mound, Hungary', 4), place(4, 'A cave, Hungary', 1)],
    });
    const pins = shown.at(-1) ?? [];
    expect(pins.map((pin) => pin.element.dataset['pick'])).toEqual([
      'genome:place-3',
      'genome:place-4',
      undefined,
      undefined,
      'genome:8',
    ]);
    expect(pins[0]?.element.getAttribute('aria-label')).toBe('A mound, Hungary: 4 people');
    expect(pins[2]?.element.textContent).toBe('A mound');
    // Right of its dot, not over it.
    expect(pins[2]?.anchor).toBeLessThan(0);
    expect(container.dataset['genomePlaces']).toBe('2');
  });

  it('draws again only when something changed, and nothing while off', () => {
    const { layer, container, shown } = mounted();
    layer.update({ cells: [cell(7, 40)], places: [] });
    layer.update({ cells: [cell(7, 40)], places: [] });
    expect(shown).toHaveLength(1);
    layer.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['genomes']).toBe('off');
    expect(container.dataset['genomePlaces']).toBe('0');
  });
});
