// @vitest-environment happy-dom
import type * as Three from 'three';
import { Group, PerspectiveCamera, Scene } from 'three';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import file from '../../../../public/data/black-holes.json' with { type: 'json' };
import { BlackHolesSchema } from '../../../data/blackHoles';
import type { LayerHost } from '../../../globe/layerHost';
import { centred } from '../../nebulae';
import { blackHoleDoor } from '../blackHoleDoor';
import { openHole } from './stage';

const gpu = vi.hoisted(() => ({ draw: vi.fn(), dispose: vi.fn(), fails: false }));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: class {
    constructor() {
      if (gpu.fails) throw new Error('no WebGL');
    }
    domElement = document.createElement('canvas');
    setPixelRatio = vi.fn();
    getPixelRatio = () => 1;
    setSize = vi.fn();
    render = gpu.draw;
    dispose = gpu.dispose;
    forceContextLoss = vi.fn();
  },
}));
// The sky is drawn into a cube by the GPU: `sky.test.ts` holds what goes in it.
vi.mock('./sky', () => ({ skyRound: () => ({ texture: null, dispose: vi.fn() }) }));

const { holes } = v.parse(BlackHolesSchema, file);
const JD = 2461401;
let still = true;
let resized: (() => void)[] = [];

beforeEach(() => {
  still = true;
  gpu.fails = false;
  resized = [];
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  vi.spyOn(window, 'matchMedia').mockImplementation(
    () => ({ matches: still }) as unknown as MediaQueryList,
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(run: () => void) {
        resized.push(run);
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  for (const [name, size] of [
    ['clientWidth', 800],
    ['clientHeight', 600],
  ] as const)
    vi.spyOn(HTMLElement.prototype, name, 'get').mockReturnValue(size);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  gpu.draw.mockClear();
  gpu.dispose.mockClear();
});

function open(key: string) {
  const hole = holes.find((each) => each.key === key);
  if (hole === undefined) throw new Error(key);
  const closed = vi.fn();
  const close = openHole({ hole, jd: JD, passage: centred, closed });
  resized.forEach((run) => {
    run();
  });
  vi.advanceTimersToNextFrame();
  const stage = document.querySelector<HTMLDialogElement>('.hole-stage');
  if (stage === null) throw new Error('no stage');
  const press = (label: string) => {
    const found = [...stage.querySelectorAll('button')].find((b) => b.textContent === label);
    if (found === undefined) throw new Error(label);
    found.click();
    vi.advanceTimersToNextFrame();
    return found;
  };
  const scale = () => stage.querySelector('.hole-scale')?.textContent;
  return { stage, press, scale, close, closed };
}

describe('a black hole close up', () => {
  it('opens on the orbit, goes in to the dark disc and says how wide the view is', () => {
    const { stage, press, scale } = open('gaia-bh1');
    expect(stage.getAttribute('aria-label')).toBe('Gaia BH1, close up');
    expect(scale()).toBe('Across this view: 4.5 Earth–Sun distances');
    expect(press('The black hole').getAttribute('aria-pressed')).toBe('true');
    expect(scale()).toBe('Across this view: 580 km');
    press('From Earth');
    expect(scale()).toBe('Across this view: 580 km');
    press('−');
    expect(scale()).toBe('Across this view: 1,700 km');
    press('+');
    expect(press('The orbit').getAttribute('aria-pressed')).toBe('true');
    expect(gpu.draw).toHaveBeenCalled();
  });

  it('sets the star going round, the date with it, and stops', () => {
    const { stage, press } = open('gaia-bh1');
    const day = () => stage.querySelector('.hole-day')?.textContent;
    expect(day()).toBe('26 December 2026 CE');
    press('Set it going');
    vi.advanceTimersByTime(1000);
    const later = day();
    expect(later).not.toBe('26 December 2026 CE');
    press('Pause');
    vi.advanceTimersByTime(1000);
    expect(day()).toBe(later);
  });

  it('offers the view from Earth only where the orbit is placed in space', () => {
    const { stage } = open('v404-cygni');
    const views = [...stage.querySelectorAll('nav button')].map((b) => b.textContent);
    expect(views).toEqual(['The orbit', 'The black hole']);
  });

  it('opens beside one alone in space, with no star to set going', () => {
    const { stage, scale } = open('ogle-2011-blg-0462');
    expect(scale()).toBe('Across this view: 480 km');
    expect(stage.textContent).toContain('It is alone');
    expect(stage.textContent).not.toContain('Set it going');
  });

  it('tells how a part is known when its chip is tapped', () => {
    const { stage, press } = open('v404-cygni');
    press('Motion of its star · Imagined');
    expect(stage.querySelector('.grade-note')?.textContent).toContain('not known here');
  });

  it('turns with a drag or the arrow keys, and zooms with the wheel or a pinch', () => {
    const { stage, scale } = open('gaia-bh1');
    const canvas = stage.querySelector('canvas');
    if (canvas === null) throw new Error('no canvas');
    canvas.setPointerCapture = vi.fn();
    const finger = (type: string, pointerId: number, clientX: number) => {
      canvas.dispatchEvent(new PointerEvent(type, { pointerId, clientX, clientY: 0 }));
      vi.advanceTimersToNextFrame();
    };
    const drawn = () => gpu.draw.mock.calls.length;
    let before = drawn();
    finger('pointerdown', 1, 100);
    finger('pointermove', 1, 140);
    expect(drawn()).toBeGreaterThan(before);
    expect(scale()).toBe('Across this view: 4.5 Earth–Sun distances');
    finger('pointerdown', 2, 240);
    finger('pointermove', 2, 340);
    expect(scale()).toBe('Across this view: 2.3 Earth–Sun distances');
    finger('pointerup', 1, 0);
    finger('pointerup', 2, 0);
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, cancelable: true }));
    vi.advanceTimersToNextFrame();
    expect(scale()).toBe('Across this view: 1.2 Earth–Sun distances');
    before = drawn();
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    vi.advanceTimersToNextFrame();
    expect(drawn()).toBe(before + 1);
  });

  it('glides to a view unless motion is kept still', () => {
    const { press, scale } = open('gaia-bh1');
    still = false;
    press('The black hole');
    expect(scale()).toBe('Across this view: 4.5 Earth–Sun distances');
    vi.advanceTimersByTime(6000);
    expect(scale()).toBe('Across this view: 580 km');
  });

  it('goes back to the Galaxy and frees what it drew with', () => {
    const { press, closed } = open('gaia-bh1');
    press('← Milky Way');
    expect(document.querySelector('.hole-stage')).toBeNull();
    expect(closed).toHaveBeenCalledOnce();
    expect(gpu.dispose).toHaveBeenCalledOnce();
  });

  it('says so where WebGL will not start, and still tells of it', () => {
    gpu.fails = true;
    const { stage } = open('gaia-bh1');
    expect(stage.textContent).toContain('needs WebGL');
    expect(stage.querySelector('h2')?.textContent).toBe('Gaia BH1');
  });
});

describe('the way in', () => {
  function door(visible: boolean) {
    const scene = new Scene();
    const galaxy = new Group();
    galaxy.name = 'galaxy';
    galaxy.visible = visible;
    const rings = new Group();
    rings.name = 'black-holes';
    scene.add(galaxy, rings);
    const camera = new PerspectiveCamera(35, 1, 0.001, 1e6);
    camera.position.z = 100;
    camera.updateMatrixWorld();
    const container = document.createElement('div');
    document.body.append(container);
    const left = vi.fn();
    const layer = blackHoleDoor(
      left,
      vi.fn(),
    )({
      scene,
      camera,
      container,
      requestRender: vi.fn(),
    } as unknown as LayerHost);
    return { layer, left, scene, rings };
  }
  const hole = holes.find(({ key }) => key === 'gaia-bh15') ?? holes[0];
  if (hole === undefined) throw new Error('no black holes');
  const stage = () => document.querySelector<HTMLDialogElement>('.hole-stage');

  it.each([true, false])('opens and closes with the link, the Galaxy drawn: %s', async (seen) => {
    const { layer, left, scene, rings } = door(seen);
    layer.update({ hole, jd: JD });
    layer.update({ hole, jd: JD });
    await vi.dynamicImportSettled();
    expect(document.querySelectorAll('.hole-stage')).toHaveLength(1);
    layer.update(null);
    expect(stage()).toBeNull();
    // Closed by the link: nobody left it.
    expect(left).not.toHaveBeenCalled();
    expect(rings.parent).toBe(scene);
  });

  it('says when the reader has left, and opens nothing given up before it loaded', async () => {
    const { layer, left } = door(true);
    layer.update({ hole, jd: JD });
    layer.update(null);
    await vi.dynamicImportSettled();
    expect(stage()).toBeNull();
    layer.update({ hole, jd: JD });
    await vi.dynamicImportSettled();
    stage()?.close();
    expect(left).toHaveBeenCalledOnce();
  });
});

describe('following the gas from V616 Monocerotis', () => {
  it('holds the stream in frame when scrubbing, then lets the star orbit and zooms to the shadow', () => {
    const { stage, press, scale, close } = open('v616-mon');
    const slider = stage.querySelector('input');
    if (!slider) throw new Error('no orbital time');
    expect(stage.textContent).toContain('5.9 solar masses · 35 km across the horizon');
    expect(stage.textContent).toContain('0.34 solar masses');
    expect(stage.textContent).toContain('same volume as the model star');
    const left = () => stage.querySelector<HTMLElement>('.donor')?.style.left;
    const start = left();
    expect(start).toBeTruthy();
    expect(stage.querySelector('.spot')?.hasAttribute('hidden')).toBe(false);
    expect(stage.querySelector('.hole-clock button')?.textContent).toBe('Play');
    slider.value = '160';
    slider.dispatchEvent(new Event('input'));
    vi.advanceTimersToNextFrame();
    expect(stage.querySelector('.hole-day')?.textContent).toBe('2:40 / 7:45');
    expect(parseFloat(left() ?? '')).toBeCloseTo(parseFloat(start ?? ''), 4);
    expect(press('Orbit').getAttribute('aria-pressed')).toBe('true');
    expect(stage.querySelector('.spot')?.hasAttribute('hidden')).toBe(true);
    press('Shadow');
    expect(scale()).toMatch(/550 km/);
    press('Gas stream');
    expect(stage.querySelector('.hole-day')?.textContent).toBe('2:40 / 7:45');
    press('Activity of the hot spot · Seen');
    expect(stage.querySelector('.grade-note')?.textContent).toContain('hydrogen');
    close();
  });

  it('animates unless reduced motion is requested, pauses and stops on exit', () => {
    still = false;
    const { stage, press, close } = open('v616-mon');
    const time = () => stage.querySelector('.hole-day')?.textContent;
    vi.advanceTimersByTime(1200);
    press('Pause');
    const paused = time();
    expect(paused).not.toBe('0:00 / 7:45');
    vi.advanceTimersByTime(500);
    expect(time()).toBe(paused);
    press('Play');
    press('Orbit');
    vi.advanceTimersByTime(1600);
    expect(time()).not.toBe(paused);
    close();
    const count = gpu.draw.mock.calls.length;
    vi.advanceTimersByTime(300);
    expect(gpu.draw).toHaveBeenCalledTimes(count);
  });
});
