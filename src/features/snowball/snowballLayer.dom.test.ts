// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/snowball.json';
import type { SnowballSites } from '../../data/snowball';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { snowballLayer } from './snowballLayer';
import { snowballMarks } from './view';

const DATA = sites as SnowballSites;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = snowballLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the snowball glaciations on the globe', () => {
  it('Given the Sturtian, Then its trigger is a ring and where it is read a dot, each named', () => {
    const { made, shown, container } = layer();
    made.update(snowballMarks(DATA, 700));
    const pins = shown.at(-1) ?? [];
    expect(pins.map((pin) => [pin.element.textContent, pin.element.className])).toEqual([
      ['Franklin province, Victoria Island', 'empire-label snowball-mark is-cause'],
      ['Mackenzie Mountains, Canada', 'empire-label snowball-mark is-record'],
      ['Otavi Mountains, Namibia', 'empire-label snowball-mark is-record'],
    ]);
    expect(pins[0]?.element.dataset['pick']).toBe('snowball:franklin');
    expect(pins[0]?.element.getAttribute('aria-label')).toBe(
      'Franklin province, Victoria Island, Sturtian glaciation: details',
    );
    expect(container.dataset['snowball']).toBe('3');
  });

  it('Given the same places as time plays on, Then they move with their plates; another glaciation’s are laid out', () => {
    const { made, shown, moved } = layer();
    made.update(snowballMarks(DATA, 700));
    made.update(snowballMarks(DATA, 699));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(snowballMarks(DATA, 640));
    expect(shown).toHaveLength(2);
  });

  it('Given the layer off, Then nothing is shown, and the same again changes nothing', () => {
    const { made, shown, moved, container } = layer();
    made.update(null);
    made.update(null);
    expect(shown).toEqual([null]);
    expect(moved).toEqual([]);
    expect(container.dataset['snowball']).toBe('off');
  });
});
