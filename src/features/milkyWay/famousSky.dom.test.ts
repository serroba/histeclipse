// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { equatorial, type Projection } from '../../globe/galaxyProjection';
import { FAMOUS, famousDistanceMly, famousKey } from './famousObjects';
import { famousSky } from './famousSky';

const first = FAMOUS[0];
const second = FAMOUS[1];
if (!first || !second) throw new Error('needs two famous objects');

function fixture(more?: Parameters<typeof famousSky>[5]) {
  const root = document.createElement('div');
  const notes = document.createElement('section');
  const select = vi.fn<(key: string | null) => void>();
  const focus = vi.fn();
  const compare = vi.fn();
  const sky = famousSky(root, notes, select, focus, compare, more);
  const pin = (name: string) => {
    const found = [...root.querySelectorAll<HTMLButtonElement>('.famous-pin')].find(
      (button) => button.title === name,
    );
    if (!found) throw new Error('no pin for ' + name);
    return found;
  };
  // Every object projects to its own pixel, 40 px apart.
  const view = (
    at: (index: number) => { x: number; y: number } | null = (i) => ({ x: 40 + 40 * i, y: 300 }),
  ): Projection => ({
    width: 80 + 40 * FAMOUS.length,
    height: 600,
    matrix: new Matrix4(),
    eye: new Vector3(),
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: (point) => {
      const index = FAMOUS.findIndex(
        (item) => equatorial(item.ra, item.dec, famousDistanceMly(item)).distanceTo(point) < 1e-6,
      );
      const p = index < 0 ? null : at(index);
      return p ? { ...p, scale: 1 } : null;
    },
  });
  return { root, notes, select, focus, sky, pin, view, compare };
}

describe('famous objects on the sky', () => {
  it('lets the selected marker give way as its picture in space takes over (#2037)', () => {
    const { sky, pin, view } = fixture();
    const key = famousKey(first);
    sky.draw(view(), 1e6, key, 1, 0.4);
    expect(pin(first.name).hidden).toBe(false);
    expect(pin(first.name).style.opacity).toBe('0.6');
    expect(pin(second.name).style.opacity).toBe('');
    sky.draw(view(), 1e6, key, 1, 1);
    expect(pin(first.name).hidden).toBe(true);
    expect(pin(second.name).hidden).toBe(false);
    sky.draw(view(), 1e6, key);
    expect(pin(first.name).hidden).toBe(false);
    expect(pin(first.name).style.opacity).toBe('');
  });

  it('shows in its card how each part is known only while the camera turns round it (#2037)', () => {
    const { sky, notes } = fixture();
    const chips = () => notes.querySelector<HTMLElement>('.grade-chips');
    sky.show(famousKey(first));
    expect(chips()?.hidden).toBe(true);
    sky.show(famousKey(first), true);
    expect(chips()?.hidden).toBe(false);
    expect(chips()?.querySelectorAll('.grade-chip').length).toBeGreaterThan(1);
    sky.show(famousKey(first), false);
    expect(chips()?.hidden).toBe(true);
    // Another selection, in its own close-up from the first, has its own chips.
    sky.show(famousKey(second), true);
    expect(chips()?.getAttribute('aria-label')).toBe(`How each part of ${second.name} is known`);
    expect(chips()?.hidden).toBe(false);
    sky.show(null);
    expect(chips()).toBeNull();
  });

  it('leads on in to a black hole from its card, only while the camera turns round it', () => {
    const way = document.createElement('button');
    const entrance = vi.fn((id: string) => (id === 'ton-618' ? way : null));
    const { sky, notes } = fixture({
      controls: document.createElement('div'),
      sight: document.createElement('div'),
      entrance,
    });
    sky.show('famous-ton-618');
    expect(notes.contains(way)).toBe(true);
    expect(way.hidden).toBe(true);
    sky.show('famous-ton-618', true);
    expect(way.hidden).toBe(false);
    sky.show('famous-oj-287', true);
    expect(notes.contains(way)).toBe(false);
    sky.show(null);
    expect(entrance.mock.calls.flat()).toEqual(['ton-618', 'oj-287']);
  });

  it('says in millions how far the nearest are, and in billions the rest', () => {
    const { sky, notes } = fixture();
    sky.show('famous-virgo-cluster');
    expect(notes.textContent).toContain('it is now about 54 million light-years away');
    sky.show('famous-ton-618');
    expect(notes.textContent).toMatch(/it is now about [\d.]+ billion light-years away/);
  });

  it('returns from the galaxy to its own wind measurement', () => {
    const { sky, notes, compare } = fixture();
    sky.show('famous-smethurst-neville');
    expect(notes.textContent).toContain('SDSS J1034+3938');
    expect(notes.textContent).toContain('1,316 km/s');
    const action = [...notes.querySelectorAll('button')].find(
      (b) => b.textContent === 'Compare winds',
    );
    action?.click();
    expect(compare).toHaveBeenCalledWith('neville');
  });

  it('marks each in range with its kind, and none while the view is still among nearby galaxies', () => {
    const { sky, pin, view } = fixture();
    sky.draw(view(), 10, null);
    expect(pin(first.name).hidden).toBe(true);
    sky.draw(view(), 1e6, null);
    for (const item of FAMOUS) {
      expect(pin(item.name).hidden, item.id).toBe(false);
      expect(pin(item.name).dataset['kind']).toBe(item.kind);
    }
    expect(pin(first.name).style.transform).toBe('translate(28px,288px)');
  });

  it('fades with the universe’s clock, and shows none before galaxies formed (#1950)', () => {
    const { root, sky, view } = fixture();
    const layer = root.querySelector<HTMLElement>('.famous-pins');
    sky.draw(view(), 1e6, null, 0.5);
    expect(layer?.style.opacity).toBe('0.5');
    expect(layer?.hidden).toBe(false);
    sky.draw(view(), 1e6, null, 0);
    expect(layer?.hidden).toBe(true);
  });

  it('never stacks two on one spot, but always shows the selected one, named', () => {
    const { sky, pin, view } = fixture();
    sky.draw(
      view(() => ({ x: 300, y: 300 })),
      100,
      famousKey(second),
    );
    expect(pin(second.name).hidden).toBe(false);
    expect(pin(second.name).hasAttribute('data-label')).toBe(true);
    expect(pin(second.name).getAttribute('aria-pressed')).toBe('true');
    expect(pin(first.name).hidden).toBe(true);
    sky.draw(
      view(() => null),
      1e6,
      null,
    );
    expect(pin(first.name).hidden).toBe(true);
  });

  it('keeps its name, not its marker, clear of a nearby galaxy’s name', () => {
    const { sky, pin, view } = fixture();
    const at = view(() => ({ x: 300, y: 300 }));
    const labelled = () => pin(first.name).hasAttribute('data-label');
    sky.draw(at, 1e6, null, 1, 0, [{ x: 250, y: 280, width: 96 }]);
    expect(labelled()).toBe(true);
    sky.draw(at, 1e6, null, 1, 0, [{ x: 250, y: 317, width: 96 }]);
    expect(labelled()).toBe(false);
    expect(pin(first.name).hidden).toBe(false);
    // The selected one is always named.
    sky.draw(at, 1e6, famousKey(first), 1, 0, [{ x: 250, y: 317, width: 96 }]);
    expect(labelled()).toBe(true);
  });

  it('drops a name, not its marker, only while it would touch the distance (#2451)', () => {
    const { sky, pin, view } = fixture();
    const at = view(() => ({ x: 300, y: 300 }));
    const labelled = () => pin(first.name).hasAttribute('data-label');
    const written = { x: 280, y: 305, w: 136, h: 34 };
    // The selected one too: its card names it.
    for (const key of [null, famousKey(first)]) {
      sky.draw({ ...at, taken: [written] }, 1e6, key);
      expect(labelled()).toBe(false);
      expect(pin(first.name).hidden).toBe(false);
      sky.draw({ ...at, taken: [{ ...written, y: 340 }] }, 1e6, key);
      expect(labelled()).toBe(true);
    }
  });

  it('flies to an object from its marker or from the list', () => {
    const { notes, sky, pin, view, select, focus } = fixture();
    sky.draw(view(), 1e6, null);
    pin(first.name).click();
    expect(focus).toHaveBeenLastCalledWith(first);
    const list = notes.querySelector('select');
    if (!list) throw new Error('no list');
    list.value = famousKey(second);
    list.dispatchEvent(new Event('change'));
    expect(select).toHaveBeenLastCalledWith(famousKey(second));
    expect(focus).toHaveBeenCalledWith(second);
    list.value = '';
    list.dispatchEvent(new Event('change'));
    expect(select).toHaveBeenLastCalledWith(null);
    expect(focus).toHaveBeenCalledTimes(2);
  });

  it('opens the card of the selected object, and the legend when none is', () => {
    const { notes, sky, select, focus } = fixture();
    const panel = notes.querySelector('details');
    const legend = notes.querySelector('.famous-legend');
    const kinds = new Set(FAMOUS.map((item) => item.kind));
    expect(legend?.querySelectorAll('li')).toHaveLength(kinds.size);
    sky.show(famousKey(first));
    expect(panel?.open).toBe(true);
    expect(panel?.querySelector('summary')?.textContent).toBe(first.name);
    expect(legend?.hasAttribute('hidden')).toBe(true);
    const card = notes.querySelector('.famous-card');
    expect(card?.textContent).toContain(first.question);
    expect(card?.textContent).toContain('Try it: ');
    expect(card?.textContent).toMatch(/now about [\d.]+ million light-years away/);
    const [zoom, clear] = notes.querySelectorAll<HTMLButtonElement>('.sky-actions button');
    zoom?.click();
    expect(focus).toHaveBeenCalledWith(first);
    clear?.click();
    expect(select).toHaveBeenLastCalledWith(null);
    sky.show(null);
    expect(notes.querySelector('.famous-card')).toBeNull();
    expect(panel?.querySelector('summary')?.textContent).toBe('Famous objects');
    expect(legend?.hasAttribute('hidden')).toBe(false);
  });

  it('lists every estimate of a figure papers disagree on, each with its source', () => {
    const contested = FAMOUS.find((item) => (item.estimates?.length ?? 0) > 0);
    if (!contested) throw new Error('expected a contested figure');
    const { notes, sky } = fixture();
    sky.show(famousKey(contested));
    const items = notes.querySelectorAll('.famous-estimates li');
    const count = (contested.estimates ?? []).reduce((n, e) => n + e.values.length, 0);
    expect(items).toHaveLength(count);
    for (const item of items) expect(item.querySelector('a.cite')).not.toBeNull();
  });

  it('draws how a lens’s images lie, says it is a drawing, and how far behind the bent light is', () => {
    const lenses = FAMOUS.filter((item) => item.lensed);
    expect(lenses.length).toBeGreaterThan(0);
    for (const lens of lenses) {
      const { notes, sky } = fixture();
      sky.show(famousKey(lens));
      const drawing = notes.querySelector('.lens-drawing');
      expect(drawing?.getAttribute('data-shape'), lens.id).toBe(lens.lensed?.shape);
      expect(drawing?.querySelector('svg')?.getAttribute('role')).toBe('img');
      expect(drawing?.querySelector('figcaption')?.textContent).toContain('not a photo');
      const card = notes.querySelector('.famous-card')?.textContent ?? '';
      expect(card).toContain('The lens’s own light set out');
      expect(card).toContain(`The light of ${lens.lensed?.name ?? ''}, behind it, set out`);
    }
  });

  it('rings a structure with a circle as wide as it is, once that is wider than its marker', () => {
    const structure = FAMOUS.find((item) => item.diameterMly !== undefined);
    if (!structure) throw new Error('expected a structure with a size');
    const diameter = structure.diameterMly ?? 0;
    const { root, sky, view } = fixture();
    const extent = () => root.querySelector<HTMLElement>('.famous-extent');
    const at = (scale: number) => {
      const base = view();
      return {
        ...base,
        project: (point: Vector3) => {
          const p = base.project(point);
          return p && { ...p, scale };
        },
      };
    };
    sky.draw(at(1), 1e6, null);
    expect(extent()?.hidden).toBe(diameter < 32);
    // 100 px across.
    sky.draw(at(100 / diameter), 1e6, null);
    expect(extent()?.hidden).toBe(false);
    expect(extent()?.style.width).toBe('100px');
    // So wide the camera is inside it.
    sky.draw(at(1e6 / diameter), 1e6, null);
    expect(extent()?.hidden).toBe(true);
  });
});
