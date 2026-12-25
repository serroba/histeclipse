// @vitest-environment happy-dom
import { Quaternion, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { pathColour } from '../../data/warmingTypes';
import { earthAnchor, floatingNames, overlaps } from './pieces';
import { testHost } from './testHost';

/** Each name as wide as 8 pixels a letter, 14 high: happy-dom lays nothing out. */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.textContent.length * 8;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(14);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('where the Earth is, for the extraction layers (#2076)', () => {
  it('reads the Earth’s centre, radius and axis from the group that carries it', () => {
    const globe = testHost();
    const anchor = earthAnchor(globe.host);
    globe.earth.position.set(1, 2, 3);
    globe.earth.scale.setScalar(2);
    globe.earth.quaternion.setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
    globe.frame();
    expect(anchor.centre(new Vector3()).toArray()).toEqual([1, 2, 3]);
    expect(anchor.radius()).toBeCloseTo(2);
    const up = new Vector3(0, 1, 0).applyQuaternion(anchor.upright(new Quaternion()));
    expect(up.x).toBeCloseTo(-1);
    expect(up.y).toBeCloseTo(0);
  });
});

describe('names floating at places in the scene (#2076)', () => {
  function named() {
    const globe = testHost(400, 300);
    const names = floatingNames(globe.host, 'is-test', () => ({
      centre: new Vector3(),
      radius: 1,
    }));
    return { globe, names, shown: () => [...globe.container.querySelectorAll('span')] };
  }

  it('puts each name over its place, and hides one behind the Earth or behind the reader', () => {
    const { globe, names, shown } = named();
    names.set([
      { text: 'Front', at: new Vector3(0, 0, 1.2) },
      { text: 'Behind', at: new Vector3(0, 0, -1.2) },
      { text: 'Back', at: new Vector3(0, 0, 9) },
    ]);
    globe.frame();
    const [front, behind, back] = shown();
    expect(front?.hidden).toBe(false);
    expect(front?.style.transform).toBe('translate(200.0px, 150.0px) translateY(-50%)');
    expect(front?.className).toBe('extraction-name');
    expect(behind?.hidden).toBe(true);
    expect(back?.hidden).toBe(true);
    expect(globe.requestRender).toHaveBeenCalled();
  });

  it('leaves out a name that would cover one before it, the years last, and keeps names on screen', () => {
    const { globe, names, shown } = named();
    names.set([
      { text: '1750', at: new Vector3(0, 1.5, 0), kind: 'is-tick' },
      { text: 'Coal', at: new Vector3(0, 1.5, 0), kind: 'is-fuel' },
      { text: 'A long name at the edge', at: new Vector3(2.5, -1.5, 0) },
    ]);
    globe.frame();
    const [coal, edge, tick] = shown();
    expect(coal?.textContent).toBe('Coal');
    expect(coal?.hidden).toBe(false);
    expect(tick?.hidden).toBe(true);
    // 23 letters: 184 pixels, ending 72 from the right edge.
    expect(edge?.style.transform).toMatch(/^translate\(144\.0px, /);
    // Each is measured once, the first time it is shown, and not again frame after frame.
    const measuring = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get');
    measuring.mockClear();
    globe.frame();
    expect(measuring).not.toHaveBeenCalled();
    expect(coal?.hidden).toBe(false);
  });

  it('ends a name further from the right edge where it asks for more room than the buttons’ (#2189)', () => {
    const { globe, names, shown } = named();
    names.set([{ text: 'A long name at the edge', at: new Vector3(2.5, -1.5, 0), aside: 190 }]);
    globe.frame();
    // 184 pixels wide, ending 190 from the right edge in place of 72.
    expect(shown()[0]?.style.transform).toMatch(/^translate\(26\.0px, /);
  });

  it('moves a name that may shift a line or more aside, in its line’s colour, and hides it with no room', () => {
    const { globe, names, shown } = named();
    const at = new Vector3(0, 1.5, 0);
    names.set([
      { text: 'High', at, kind: 'is-path', colour: pathColour('SSP3-7.0'), shifts: true },
      { text: 'Low', at, kind: 'is-path', colour: pathColour('SSP1-2.6'), shifts: true },
      { text: 'Lowest', at, kind: 'is-path', shifts: true },
      { text: 'Fixed', at },
    ]);
    globe.frame();
    const [high, low, lowest, fixed] = shown();
    const top = (name: HTMLElement | undefined) =>
      Number(/, (-?[\d.]+)px\)/.exec(name?.style.transform ?? '')?.[1]);
    // The first keeps its place; the next stands a line (14 pixels) above, the third a line below.
    expect(top(low)).toBeCloseTo(top(high) - 14);
    expect(top(lowest)).toBeCloseTo(top(high) + 14);
    expect(high?.style.color).toBe(pathColour('SSP3-7.0'));
    expect(lowest?.style.color).toBe('');
    // One that may not shift is left out, as before.
    expect(fixed?.hidden).toBe(true);
    // Seven places in all: the eighth name there finds none.
    names.set(
      Array.from({ length: 8 }, (_, i) => ({ text: `Name ${String(i)}`, at, shifts: true })),
    );
    globe.frame();
    expect(shown().map((name) => name.hidden)).toEqual([
      ...Array.from({ length: 7 }, () => false),
      true,
    ]);
  });

  it('moves a name down first where the names run from the top of a stack to its foot (#2186)', () => {
    const { globe, names, shown } = named();
    const at = new Vector3(0, 1.5, 0);
    names.set(['High', 'Low', 'Lowest'].map((text) => ({ text, at, shifts: 'down' as const })));
    globe.frame();
    const tops = shown().map((name) => Number(/, (-?[\d.]+)px\)/.exec(name.style.transform)?.[1]));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(3);
  });

  it('lifts a name over the panel at the page’s foot, on a backing (#2075)', () => {
    const { globe, names, shown } = named();
    const app = document.createElement('div');
    app.id = 'app';
    app.style.setProperty('--free-bottom', '100px');
    app.append(globe.container);
    const low = new Vector3(0, -1.5, 0);
    names.set([
      { text: 'Lifted', at: low, lifts: true },
      { text: 'High enough', at: new Vector3(0, 1.5, 0), lifts: true },
    ]);
    globe.frame();
    const [lifted, high] = shown();
    // 300 pixels less the panel's 100, 6 to spare and half the name's 14.
    expect(lifted?.style.transform).toMatch(/, 187\.0px\)/);
    expect(lifted?.classList.contains('is-lifted')).toBe(true);
    expect(high?.classList.contains('is-lifted')).toBe(false);
  });

  it('hides a name whose place is off the screen, if asked, and one under a panel (#2075)', () => {
    const globe = testHost(400, 300);
    const earth = () => ({ centre: new Vector3(), radius: 0 });
    const names = floatingNames(globe.host, 'is-test', earth, () => [[0, 0, 400, 100]]);
    names.set([
      { text: 'Off', at: new Vector3(9, -1, 0), inView: true },
      { text: 'Kept', at: new Vector3(9, -1, 0) },
      { text: 'Under a panel', at: new Vector3(0, 1.5, 0) },
      { text: 'Clear', at: new Vector3(0, 0, 0), inView: true },
    ]);
    globe.frame();
    const shown = [...globe.container.querySelectorAll('span')];
    expect(shown.map((name) => name.hidden)).toEqual([true, false, true, false]);
  });

  it('hides a name with a dot at its place where it could not stand beside it (#2078)', () => {
    const { globe, names, shown } = named();
    names.set([
      { text: 'Beside', at: new Vector3(0, 0, 1.01), pinned: true },
      { text: 'By the right edge', at: new Vector3(2.5, -1.5, 0), pinned: true },
      { text: 'By the right edge', at: new Vector3(2.5, -1.5, 0) },
    ]);
    globe.frame();
    expect(shown().map((name) => name.hidden)).toEqual([false, true, false]);
  });

  it('hides a name on ground seen edge on (#2075)', () => {
    const { globe, names, shown } = named();
    names.set([
      { text: 'Facing', at: new Vector3(0, 0, 1.01), grounded: true },
      { text: 'Edge on', at: new Vector3(0.98, 0, 0.25), grounded: true },
    ]);
    globe.frame();
    expect(shown().map((name) => name.hidden)).toEqual([false, true]);
  });

  it('keeps clear of the names of a set made before it, until that one is let go (#2075)', () => {
    const { globe, names } = named();
    const later = floatingNames(globe.host, 'later', () => ({ centre: new Vector3(), radius: 1 }));
    const at = new Vector3(0, 1.5, 0);
    names.set([{ text: 'First', at }]);
    later.set([{ text: 'Second', at }]);
    globe.frame();
    const second = () => globe.container.querySelector<HTMLElement>('.later span');
    expect(second()?.hidden).toBe(true);
    names.dispose();
    globe.frame();
    expect(second()?.hidden).toBe(false);
  });

  it('clears its names, and stops placing them once let go', () => {
    const { globe, names, shown } = named();
    names.set([{ text: 'Front', at: new Vector3(0, 0, 1.2) }]);
    names.set([]);
    expect(shown()).toEqual([]);
    names.dispose();
    globe.frame();
    expect(globe.container.children).toHaveLength(0);
  });

  it('knows when two boxes cover each other', () => {
    expect(overlaps([0, 0, 10, 10], [5, 5, 15, 15])).toBe(true);
    expect(overlaps([0, 0, 10, 10], [10, 0, 20, 10])).toBe(false);
    expect(overlaps([], [])).toBe(false);
  });
});
