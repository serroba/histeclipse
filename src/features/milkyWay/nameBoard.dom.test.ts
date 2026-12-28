// @vitest-environment happy-dom
import { PerspectiveCamera, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { createZoomRail } from '../../ui/zoomRail';
import { nameSource, ruledLabels, type Offered } from './nameBoard';
import { LY } from './topicLight';

let clock = 0;
/** Milliseconds between one frame and the next. */
let step = 1000;
beforeEach(() => {
  step = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += step));
  // Each name 60 px by 16, as no page is laid out here.
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(16);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.replaceChildren();
});

/** A phone's globe, the camera `ly` light-years out on +z looking back at Earth. */
function phone(ly = 1000, width = 409) {
  const container = document.createElement('div');
  document.body.append(container);
  Object.defineProperty(container, 'clientWidth', { value: width, configurable: true });
  Object.defineProperty(container, 'clientHeight', { value: 879 });
  const camera = new PerspectiveCamera(35, width / 879, 1e-4, 2e15);
  const hooks: (() => void)[] = [];
  const requestRender = vi.fn();
  const host = {
    camera,
    container,
    requestRender,
    pickable: vi.fn(),
    afterRender: (hook: () => void) => hooks.push(hook),
  } as unknown as LayerHost;
  const frame = (from = ly, away = false) => {
    camera.position.set(0, 0, from * LY);
    camera.lookAt(0, 0, away ? 2 * from * LY : 0);
    camera.updateMatrixWorld(true);
    for (const hook of hooks) hook();
  };
  const drawn = () =>
    [...container.querySelectorAll<HTMLButtonElement>('.ruled-name')].filter(
      (one) => one.hidden === false,
    );
  return { host, container, camera, frame, drawn, requestRender };
}

/** `count` black holes in a row down the middle of the view, 30 light-years apart at 1,000. */
const row = (count: number, over: Partial<Offered> = {}): Offered[] =>
  Array.from({ length: count }, (_, index) => ({
    key: `hole-${String(index)}`,
    kind: 'black-hole' as const,
    name: `Hole ${'abcdefghijklmnopqrstuvwxyz'[index] ?? ''}`,
    at: new Vector3(0, (index - count / 2) * 30 * LY, 0),
    weight: -index,
    ...over,
  }));

const options = { className: 'hole-labels', labelClass: 'hole-name', testId: 'hole-names' };

describe('the board every name in space is drawn on', () => {
  it('draws no more buttons than the budget: 6 on a phone, 12 on a wide screen', () => {
    for (const [width, most] of [
      [409, 6],
      [1280, 12],
    ] as const) {
      const { host, frame, drawn, container } = phone(1000, width);
      nameSource(host, options).offer(row(20));
      frame();
      expect(drawn()).toHaveLength(most);
      // Not hidden ones kept by: those not drawn are not in the page at all.
      expect(container.querySelectorAll('button')).toHaveLength(most);
      expect(
        container.querySelector('[data-testid="hole-names"]')?.getAttribute('data-named'),
      ).toBe(String(most));
    }
  });

  it('counts the names others draw against the budget, and keeps clear of the controls', () => {
    const { host, frame, drawn, container } = phone();
    const control = (className: string, box: DOMRect) => {
      const made = document.createElement('div');
      made.className = className;
      made.getBoundingClientRect = () => box;
      container.append(made);
    };
    control('space-marker', new DOMRect(10, 10, 40, 16));
    control('hud', new DOMRect(0, 0, 409, 400));
    nameSource(host, options).offer(row(20));
    frame();
    expect(drawn()).toHaveLength(5);
    for (const one of drawn()) {
      const [, y = 0] = one.style.transform.match(/[\d.]+/g)?.map(Number) ?? [];
      expect(y - 8).toBeGreaterThanOrEqual(404);
    }
  });

  it('puts no name under the distance the zoom writes beside its knob (#2431)', () => {
    const { host, frame, drawn, container } = phone();
    // The zoom's own rail, so that what the board looks for is what the rail draws.
    const act = vi.fn();
    const rail = createZoomRail({
      onZoom: act,
      onOrbits: act,
      onSpacecraft: act,
      onWhyHere: act,
      onInterior: act,
      onEarth: act,
    });
    rail.render({ body: 'earth', near: 1.05, distance: 3 });
    container.append(rail.root);
    const distance = rail.root.querySelector<HTMLElement>('[data-testid="zoom-readout"]');
    if (distance === null) throw new Error('The rail writes no distance');
    const [hole] = row(1);
    if (hole === undefined) throw new Error('No name to offer');
    nameSource(host, options).offer([{ ...hole, at: new Vector3() }]);
    frame();
    expect(drawn()).toHaveLength(1);
    // Across the middle of the view, where the name was.
    distance.getBoundingClientRect = () => new DOMRect(0, 400, 409, 80);
    frame();
    expect(drawn()).toHaveLength(0);
  });

  it('puts no name on a wide screen’s nebula dot, which gives way to none on a phone (#2309)', () => {
    for (const [phoneMarks, placed] of [
      [false, 'left'],
      [true, 'right'],
    ] as const) {
      const { host, frame, drawn, container } = phone(1000, 1280);
      // A nebula's dot just right of the one black hole's mark, in the middle of the view.
      const map = document.createElement('div');
      map.className = phoneMarks ? 'neb-map is-dots' : 'neb-map';
      map.innerHTML = '<button class="neb-pin"><i><b></b></i></button>';
      const dot = map.querySelector('b');
      if (dot === null) throw new Error('no dot');
      dot.getBoundingClientRect = () => new DOMRect(660, 434, 12, 12);
      container.append(map);
      nameSource(host, options).offer(row(1, { at: new Vector3(0, 0, 0) }));
      frame();
      const [name] = drawn();
      expect(name?.classList.contains('is-left')).toBe(placed === 'left');
      // The Sun's name keeps its place, on a dot or not: the nebulae are all round it.
      const sun = nameSource(host, { ...options, labelClass: 'sun-name' });
      sun.offer([{ key: 'sun', kind: 'sun', name: 'Sun', at: new Vector3(0, 0, 0) }]);
      frame();
      expect(container.querySelector('.sun-name')?.classList.contains('is-left')).toBe(false);
      sun.offer(null);
      // And a dot is no name: it takes nothing from the budget.
      nameSource(host, options).offer(row(20));
      frame();
      expect(drawn()).toHaveLength(12);
      container.remove();
    }
  });

  it('draws no catalogue number at rest, and one for the thing picked', () => {
    const { host, frame, drawn } = phone();
    const names = nameSource(host, options);
    names.offer(row(1, { name: 'HD 145377' }));
    frame();
    expect(drawn()).toEqual([]);
    names.offer(row(1, { name: 'HD 145377', selected: true }));
    frame();
    expect(drawn().map(({ textContent }) => textContent)).toEqual(['HD 145377']);
  });

  it('dresses a name with what a tap is told by, in its own kind’s layer', () => {
    const { host, frame, drawn, container } = phone();
    const layer = document.createElement('div');
    container.append(layer);
    nameSource(host, { ...options, layer }).offer(
      row(1, { pick: 'galaxy:hole', data: { host: 'host-7' }, opacity: 0.5 }),
    );
    frame();
    const [name] = drawn();
    expect(name?.parentElement).toBe(layer);
    expect([name?.dataset['pick'], name?.dataset['host'], name?.style.opacity]).toEqual([
      'galaxy:hole',
      'host-7',
      '0.5',
    ]);
    expect(name?.className).toBe('space-name ruled-name hole-name');
  });

  it('asks for a frame when the names offered change, and not when they are the same', () => {
    const { host, requestRender } = phone();
    const names = nameSource(host, options);
    names.offer(row(3));
    expect(requestRender).toHaveBeenCalledOnce();
    names.offer(row(3));
    expect(requestRender).toHaveBeenCalledOnce();
    names.offer(null);
    expect(requestRender).toHaveBeenCalledTimes(2);
  });

  it('between choices keeps each name beside its mark, and chooses again once the camera rests', () => {
    vi.useFakeTimers();
    const { host, frame, drawn, requestRender } = phone();
    nameSource(host, options).offer([
      { key: 'a', kind: 'black-hole', name: 'Cygnus X-1', at: new Vector3(0, 100 * LY, 0) },
    ]);
    frame();
    const before = drawn()[0]?.style.transform;
    // The next frame comes too soon for a choice: the name follows its mark.
    step = 16;
    requestRender.mockClear();
    frame(500);
    expect(drawn()[0]?.style.transform).not.toBe(before);
    // Behind the camera it is hidden, not left where it was.
    frame(500, true);
    expect(drawn()).toEqual([]);
    expect(requestRender).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(requestRender).toHaveBeenCalledOnce();
  });

  it('takes a name away when it is offered no longer, or its layer is hidden', () => {
    const { host, frame, drawn, container } = phone();
    const layer = document.createElement('div');
    container.append(layer);
    const names = nameSource(host, { ...options, layer });
    names.offer(row(2));
    frame();
    expect(drawn()).toHaveLength(2);
    layer.hidden = true;
    frame();
    expect(drawn()).toEqual([]);
    layer.hidden = false;
    names.offer(null);
    frame();
    expect(container.querySelectorAll('.ruled-name')).toHaveLength(0);
  });

  it('names a group’s own places through its matrix, a tap picking each by its key', () => {
    const { host, frame, drawn, camera } = phone();
    const labels = ruledLabels(host, { ...options, pickPrefix: 'galaxy' });
    camera.updateMatrixWorld(true);
    labels.show([{ key: 'sun', kind: 'sun', name: 'Sun', at: [0, 0, 0] }], camera.matrixWorld);
    // Carried by the camera's own matrix it would lie at the camera: seen from twice as far.
    frame(2000);
    expect(drawn().map(({ dataset }) => dataset['pick'])).toEqual(['galaxy:sun']);
    labels.show(null, camera.matrixWorld);
    frame(2000);
    expect(drawn()).toEqual([]);
  });
});
