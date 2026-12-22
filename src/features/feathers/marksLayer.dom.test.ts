// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/feathers.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { featherMarksLayer } from './marksLayer';
import { featherMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = featherMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the feathered finds on the globe', () => {
  it('Given the Late Jurassic of Bavaria, Then each find is a dot coloured by its feathers’ stage, named', () => {
    const { made, shown, container } = layer();
    made.update(featherMarks(DATA, 150));
    const pins = shown.at(-1) ?? [];
    expect(pins.map((pin) => [pin.element.textContent, pin.element.className])).toEqual([
      ['Sciurumimus albersdoerferi', 'empire-label find-mark feather-mark is-stage-I'],
      ['Archaeopteryx? The isolated feather', 'empire-label find-mark feather-mark is-stage-V'],
      ['Archaeopteryx, the Berlin specimen', 'empire-label find-mark feather-mark is-stage-V'],
    ]);
    expect(pins[0]?.element.dataset['pick']).toBe('feather:sciurumimus');
    expect(pins[0]?.element.getAttribute('aria-label')).toBe('Sciurumimus albersdoerferi: details');
    expect(container.dataset['feathers']).toBe('3');
  });

  it('names the two pterosaurs by locality and gives each a separate marker and leader', () => {
    const { made, shown } = layer();
    made.update(featherMarks(DATA, 160));
    const pins = shown.at(-1) ?? [];
    const sites = pins.filter(
      (pin) => pin.element.dataset['pick']?.startsWith('feather:anurognathid-') === true,
    );
    expect(sites.map((pin) => pin.element.textContent)).toEqual([
      'Pterosaur · Mutoudeng',
      'Pterosaur · Daohugou',
    ]);
    for (const pin of sites) expect(pin.leader?.parentElement).toBe(pin.element);
  });

  it('Given the Gobi, Then indirect evidence has a class of its own', () => {
    const { made, shown } = layer();
    made.update(featherMarks(DATA, 75));
    const classes = (shown.at(-1) ?? []).map((pin) => pin.element.className);
    expect(classes).toContain('empire-label find-mark feather-mark is-stage-indirect');
  });

  it('Given the same finds as time plays on, Then they are moved with their plates, not laid out again', () => {
    const { made, shown, moved } = layer();
    made.update(featherMarks(DATA, 150));
    made.update(featherMarks(DATA, 149));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
  });

  it('Given the layer off, Then nothing is shown, and the same again changes nothing', () => {
    const { made, shown, moved, container } = layer();
    made.update(null);
    made.update(null);
    expect(shown).toEqual([null]);
    expect(moved).toEqual([]);
    expect(container.dataset['feathers']).toBe('off');
  });
});
