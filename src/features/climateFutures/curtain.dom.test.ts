// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import index from '../../../public/data/warming-levels/index.json';
import type { WarmingLevels, WarmingMap } from '../../data/warmingLevels';
import type { LayerHost } from '../../globe/layerHost';
import { curtainLayer, twoFutures, type CurtainSides } from './curtain';

const levels = index as unknown as WarmingLevels;
const maps = [1.5, 2, 3, 4].map((level) => ({ variable: 'temperature', level }) as WarmingMap);
const [first, second, , fourth] = maps;
const paths = { scenario: 'SSP1-2.6', compare: 'SSP5-8.5' } as const;
/** The year's page with the field's map on the globe. */
const field = { year: true, step: null, row: false, distance: 4 };

describe('two futures on the globe (#2405)', () => {
  it('Given one path, or something else on the globe, Then there is no curtain', () => {
    const none = { other: undefined, beyond: false, sides: null };
    const shown = { index: levels, data: maps, map: first };
    const late = { ...paths, year: 2090 };
    expect(twoFutures(field, { ...late, compare: null }, shown)).toEqual(none);
    // Another page, a step of London's plan on the estuary, or a row's own map.
    expect(twoFutures({ ...field, year: false }, late, shown)).toEqual(none);
    expect(twoFutures({ ...field, step: 2 }, late, shown)).toEqual(none);
    expect(twoFutures({ ...field, row: true }, late, shown)).toEqual(none);
    // Out where the Moon is in the view, the Earth is too small a part of it.
    expect(twoFutures({ ...field, distance: 12 }, late, shown).sides).not.toBeNull();
    expect(twoFutures({ ...field, distance: 12.5 }, late, shown)).toEqual(none);
  });

  it('Given two paths, Then the other shows the map of the highest level it has passed', () => {
    const late = twoFutures(
      field,
      { ...paths, year: 2090 },
      { index: levels, data: maps, map: first },
    );
    expect(late.other).toBe(fourth);
    expect(late.beyond).toBe(true);
    expect(late.sides).toEqual({
      left: { path: 'SSP1-2.6', level: 1.5 },
      right: { path: 'SSP5-8.5', level: 4 },
    });
    // Reversed, the path that warms less is the one beyond the curtain.
    const turned = twoFutures(
      field,
      { scenario: 'SSP5-8.5', compare: 'SSP1-2.6', year: 2090 },
      { index: levels, data: maps, map: fourth },
    );
    expect(turned.other).toBe(first);
  });

  it('Given a year before either path has a map, Then there is nothing to hang a curtain between', () => {
    const early = twoFutures(
      field,
      { ...paths, year: 2027 },
      { index: levels, data: maps, map: undefined },
    );
    expect(early).toEqual({ other: undefined, beyond: false, sides: null });
  });

  it('Given only one path with a map, or maps still on their way, Then the other side says so', () => {
    // The first has its map; the other's are not loaded yet.
    const waiting = twoFutures(
      field,
      { ...paths, year: 2090 },
      { index: null, data: null, map: second },
    );
    expect(waiting.other).toBeNull();
    expect(waiting.beyond).toBe(false);
    expect(waiting.sides?.right).toEqual({ path: 'SSP5-8.5', level: null });
  });
});

/** A globe 400 px wide, 100 of them under a panel at the left, with the curtain hung in it. */
function hung() {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { value: 400 });
  container.style.setProperty('--free-left', '100px');
  document.body.append(container);
  const curtainAt = vi.fn();
  const layer = curtainLayer({ container, curtainAt } as unknown as LayerHost<'curtainAt'>);
  const root = container.querySelector<HTMLElement>('.futures-curtain');
  const grip = container.querySelector<HTMLInputElement>('.curtain-grip');
  if (root === null || grip === null) throw new Error('no curtain');
  const names = (): (string | null)[] =>
    [...container.querySelectorAll('.curtain-name')].map((name) => name.textContent);
  return { layer, root, grip, names, curtainAt, container };
}

const sides: CurtainSides = {
  left: { path: 'SSP1-2.6', level: 1.5 },
  right: { path: 'SSP5-8.5', level: 4 },
};

describe('the curtain over the globe (#2405)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('Given no two futures, Then it is put away and the globe is drawn as ever', () => {
    const { layer, root, curtainAt } = hung();
    layer.update(null);
    expect(root.hidden).toBe(true);
    expect(curtainAt).not.toHaveBeenCalled();
    layer.update(sides);
    layer.update(null);
    expect(root.hidden).toBe(true);
    expect(curtainAt).toHaveBeenLastCalledWith(null);
  });

  it('Given two futures, Then it hangs down the middle of the free space, each side named', () => {
    const { layer, root, grip, names, curtainAt } = hung();
    layer.update(sides);
    expect(root.hidden).toBe(false);
    expect(names()).toEqual(['Low pathmap at 1.5°C', 'Very high pathmap at 4°C']);
    // Half of the 300 px left free, past the 100 px under the panel.
    expect(curtainAt).toHaveBeenLastCalledWith(250);
    expect(root.style.getPropertyValue('--at')).toBe('0.5');
    expect(grip.getAttribute('aria-valuetext')).toBe(
      '50% along the slider. Low path, map at 1.5°C on the left; Very high path, map at 4°C on the right',
    );
  });

  it('Given a path with no map yet, Then its side says so', () => {
    const { layer, names } = hung();
    layer.update({ ...sides, left: { path: 'SSP1-1.9', level: null } });
    expect(names()[0]).toBe('Very low pathno map yet');
  });

  it('Given the grip moved, Then the line follows and the globe is told where it is', () => {
    const { layer, root, grip, curtainAt } = hung();
    layer.update(sides);
    grip.value = '20';
    grip.dispatchEvent(new Event('input'));
    expect(curtainAt).toHaveBeenLastCalledWith(160);
    expect(root.style.getPropertyValue('--at')).toBe('0.2');
    expect(grip.getAttribute('aria-valuetext')).toMatch(/^20% along/);
    // It stays where it was put while the maps change under it.
    layer.update({ ...sides, right: { path: 'SSP5-8.5', level: 3 } });
    expect(curtainAt).toHaveBeenLastCalledWith(160);
    expect(grip.getAttribute('aria-valuetext')).toMatch(/^20% along.*3°C on the right/);
  });

  it('Given the same futures again, Then nothing is laid out again', () => {
    const { layer, curtainAt } = hung();
    layer.update(sides);
    layer.update({ ...sides });
    expect(curtainAt).toHaveBeenCalledTimes(1);
  });

  it('Given the free space changes, Then the line keeps its share of it', () => {
    const { layer, container, curtainAt } = hung();
    layer.update(sides);
    container.style.setProperty('--free-left', '0px');
    document.dispatchEvent(new Event('free-space'));
    expect(curtainAt).toHaveBeenLastCalledWith(200);
    // Put away, it follows nothing.
    layer.update(null);
    curtainAt.mockClear();
    dispatchEvent(new Event('resize'));
    expect(curtainAt).not.toHaveBeenCalled();
  });

  it('Given panels over the globe’s sides, Then the grip stops at their edges and a name behind one goes', () => {
    const { layer, root, grip, curtainAt } = hung();
    const panel = document.body.appendChild(document.createElement('aside'));
    // The free space is 300 px wide from x = 100; a panel covers its first 90 px, a rail its
    // last 30, and the screen ends where it does.
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 300, 200));
    const under = vi.spyOn(document, 'elementFromPoint');
    under.mockImplementation((x, y) => {
      expect(y).toBeCloseTo(156);
      // It is asked while the curtain itself can be found.
      expect(root.style.pointerEvents).toBe('auto');
      if (x >= 400) return null;
      return x < 190 || x > 370 ? panel : root;
    });
    for (const name of root.querySelectorAll<HTMLElement>('.curtain-name'))
      Object.defineProperty(name, 'offsetWidth', { value: 60 });
    layer.update(sides);
    // The middle is clear: the line hangs there. The grip's room runs from three tenths to
    // nine tenths of the width, less half a grip at each end; the left name has no room in it.
    expect(curtainAt).toHaveBeenLastCalledWith(250);
    const from = Number(root.style.getPropertyValue('--from'));
    const to = Number(root.style.getPropertyValue('--to'));
    expect(from).toBeCloseTo(0.3 + 22 / 300);
    expect(to).toBeCloseTo(0.9 - 22 / 300);
    const cut = (): boolean[] =>
      [...root.querySelectorAll('.curtain-name')].map((name) => name.classList.contains('is-cut'));
    expect(cut()).toEqual([true, false]);
    // Pulled as far left as it goes, the grip is clear of the panel.
    grip.value = '0';
    grip.dispatchEvent(new Event('input'));
    expect(curtainAt.mock.lastCall?.[0]).toBeCloseTo(100 + from * 300);
    expect(cut()).toEqual([true, false]);
    // The panel goes. Both ends leave space to take hold of the grip again.
    under.mockReturnValue(grip);
    document.dispatchEvent(new Event('panels-placed'));
    expect(root.style.pointerEvents).toBe('');
    expect(Number(root.style.getPropertyValue('--from'))).toBeCloseTo(22 / 300);
    expect(Number(root.style.getPropertyValue('--to'))).toBeCloseTo(1 - 22 / 300);
    expect(curtainAt.mock.lastCall?.[0]).toBeCloseTo(100 + from * 300);
    expect(grip.value).toBe('35');
    expect(grip.getAttribute('aria-valuetext')).toMatch(/^35% along/);
    under.mockRestore();
  });

  it('Given something over the whole of the grip’s height, Then the line stays in the middle', () => {
    const { layer, root, grip, curtainAt } = hung();
    const sheet = document.body.appendChild(document.createElement('aside'));
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 0, 200));
    const under = vi.spyOn(document, 'elementFromPoint').mockReturnValue(sheet);
    layer.update(sides);
    expect(curtainAt).toHaveBeenLastCalledWith(250);
    grip.value = '0';
    grip.dispatchEvent(new Event('input'));
    expect(curtainAt).toHaveBeenLastCalledWith(250);
    under.mockRestore();
  });

  it('Given it is taken down, Then it leaves the page and the globe', () => {
    const { layer, container, curtainAt } = hung();
    layer.update(sides);
    layer.dispose?.();
    expect(container.querySelector('.futures-curtain')).toBeNull();
    expect(curtainAt).toHaveBeenLastCalledWith(null);
    curtainAt.mockClear();
    document.dispatchEvent(new Event('free-space'));
    document.dispatchEvent(new Event('panels-placed'));
    expect(curtainAt).not.toHaveBeenCalled();
  });
});
