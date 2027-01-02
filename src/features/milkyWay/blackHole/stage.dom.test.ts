// @vitest-environment happy-dom
import type * as Three from 'three';
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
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
    (query) =>
      ({
        matches: still && query.includes('reduced-motion'),
        addEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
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
  const { close } = openHole({ hole, jd: JD, passage: centred, closed });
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
  const scale = () => stage.querySelector('.zoom-reading')?.textContent;
  const live = () => {
    const node = stage.querySelector<HTMLButtonElement>('.hole-live');
    if (node === null) throw new Error('no live clock');
    return node;
  };
  return { stage, press, scale, live, close, closed };
}

describe('observations and maths in a binary', () => {
  it.each([
    {
      key: 'cygnus-x1',
      evidence: '5.6 days ÷ 4 ≈ 1.4 days',
      references: [
        'https://doi.org/10.1038/s41550-026-02828-3',
        'https://arxiv.org/html/2512.09645v1#S0.F1',
        'https://arxiv.org/pdf/2504.05885#page=9',
        'https://doi.org/10.1051/0004-6361/202554184',
        'https://doi.org/10.1051/0004-6361/202450910',
      ],
      initial: 'r = 2.0  →  383 km/s',
      low: '20 km/s',
      high: '827 km/s',
    },
    {
      key: 'v616-mon',
      evidence: 'Mass in Suns ≈ 3.15 / sin³(i)',
      references: [
        'https://doi.org/10.1051/0004-6361/201014088',
        'https://arxiv.org/pdf/1004.0435#page=4',
        'https://doi.org/10.1093/mnras/stx2071',
        'https://arxiv.org/pdf/1708.08209#page=4',
        'https://arxiv.org/pdf/1708.08209#page=5',
      ],
      initial: 'i = 54.1°  →  5.93 Suns',
      low: '11.86 Suns',
      high: '3.15 Suns',
    },
  ])(
    'links the measurements and lets readers try the calculation for $key',
    ({ key, evidence, references, initial, low, high }) => {
      const { stage, close, live } = open(key);
      const panel = stage.querySelector('.binary-evidence details:last-child');
      const trial = panel?.querySelector('input');
      if (!panel || !trial) throw new Error('missing evidence');
      expect(panel.querySelector('summary')?.textContent).toBe('Observations & maths');
      expect(panel.textContent).toContain(evidence);
      expect([...panel.querySelectorAll('a')].map((a) => a.href)).toEqual(
        expect.arrayContaining(references),
      );
      const prediction = () => panel.querySelector('output')?.textContent;
      expect(prediction()).toBe(initial);
      for (const [value, result] of [
        [trial.min, low],
        [trial.max, high],
      ] as const) {
        trial.value = value;
        trial.dispatchEvent(new Event('input'));
        expect(prediction()).toContain(result);
      }
      expect(live().textContent).toContain('Time stopped');
      close();
    },
  );
});

describe('a black hole close up', () => {
  it('compares winds even with time stopped, follows the pair and returns from the shadow', () => {
    const { stage, press, live, close, closed } = open('cygnus-x1');
    const caption = () => stage.querySelector('.binary-caption')?.textContent;
    expect(caption()).toContain('all directions');
    expect(stage.textContent).not.toContain('Hot spot');
    expect(live().textContent).toContain('Time stopped');
    expect(caption()).toContain('bends both plasma jets');
    const scene = gpu.draw.mock.lastCall?.[0] as Scene;
    const screen = scene.children[0] as Three.Mesh<Three.PlaneGeometry, Three.ShaderMaterial>;
    const jetTime = () => screen.material.uniforms['watched']?.value as number;
    expect(jetTime()).toBe(0);
    press('Activity of the plasma jets · Seen');
    const note = stage.querySelector('.grade-note');
    expect(note?.textContent).toContain('Radio telescopes');
    expect(note?.querySelector('a')?.href).toBe('https://doi.org/10.1038/s41550-026-02828-3');
    press('Motion of the plasma jets · Modelled');
    expect(note?.textContent).toContain('exaggerate the bend');
    const focus = press('Focus the wind');
    expect(focus.getAttribute('aria-pressed')).toBe('true');
    expect(caption()).toContain('Amber');
    expect(live().textContent).toContain('Time stopped');
    press('Shadow');
    expect(focus.hidden).toBe(true);
    expect(caption()).toContain('Light bends');
    press('Orbit');
    expect(focus.hidden).toBe(false);
    press('Focus the wind');
    expect(caption()).toContain('5.6 days');
    expect(caption()).toContain('bend away from the star');
    press('Stellar wind');
    expect(caption()).toContain('all directions');
    live().click();
    expect(live().title).toBe('Stop time');
    vi.advanceTimersByTime(200);
    live().click();
    vi.advanceTimersToNextFrame();
    const paused = jetTime();
    expect(paused).toBeGreaterThan(0);
    press('Shadow');
    vi.advanceTimersByTime(200);
    expect(jetTime()).toBe(paused);
    close();
    expect(closed).toHaveBeenCalledOnce();
  });

  it('opens on the orbit, goes in to the dark disc and says how far off it is', () => {
    const { stage, press, scale } = open('gaia-bh1');
    expect(stage.getAttribute('aria-label')).toBe('Gaia BH1, close up');
    expect(scale()).toBe('5.2 AU');
    expect(press('The black hole').getAttribute('aria-pressed')).toBe('true');
    expect(scale()).toBe('670 km');
    press('From Earth');
    expect(scale()).toBe('670 km');
    press('−');
    expect(scale()).toBe('3,300 km');
    press('+');
    expect(press('The orbit').getAttribute('aria-pressed')).toBe('true');
    expect(gpu.draw).toHaveBeenCalled();
  });

  it('has the ruler of every view in space, from its star in to the black hole', () => {
    const { stage, press, scale } = open('gaia-bh1');
    const reading = stage.querySelector<HTMLElement>('.zoom-reading');
    const slider = stage.querySelector<HTMLInputElement>('.zoom-slider');
    if (reading === null || slider === null) throw new Error('no ruler');
    const reached = () => stage.querySelector('.zoom-stop[aria-pressed="true"]')?.textContent;
    expect(reached()).toBe('Its star');
    expect(slider.getAttribute('aria-valuetext')).toBe('5.2 AU from the black hole');
    expect(reading.title).toContain('from the Earth to the Sun');
    press('Black hole');
    expect(reached()).toBe('Black hole');
    expect(scale()).toBe('670 km');
    expect(reading.title).toContain('Earth is 19 times as wide');
    reading.click();
    expect(stage.querySelector('.term-tip')?.textContent).toContain('middle of the black hole');
    slider.value = '1000';
    slider.dispatchEvent(new Event('input'));
    vi.advanceTimersToNextFrame();
    expect(scale()).toBe('8.1 AU');
    expect(slider.value).toBe('1000');
  });

  it('sets the star going round, the date with it, and stops', () => {
    const { stage, press } = open('gaia-bh1');
    const day = () => stage.querySelector('.hole-day')?.textContent;
    const speed = () => stage.querySelector<HTMLElement>('.hole-speed');
    expect(day()).toBe('26 December 2026 CE');
    expect(speed()?.hidden).toBe(true);
    press('Set it going');
    expect(speed()?.hidden).toBe(false);
    expect(speed()?.textContent).toBe('Sped up 1.1 million times: 13 days pass every second');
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
    expect(scale()).toBe('550 km');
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
    expect(scale()).toBe('5.2 AU');
    finger('pointerdown', 2, 240);
    finger('pointermove', 2, 340);
    expect(scale()).toBe('2.6 AU');
    finger('pointerup', 1, 0);
    finger('pointerup', 2, 0);
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, cancelable: true }));
    vi.advanceTimersToNextFrame();
    expect(scale()).toBe('1.4 AU');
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
    expect(scale()).toBe('5.2 AU');
    vi.advanceTimersByTime(6000);
    expect(scale()).toBe('670 km');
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
    expect(stage.querySelector<HTMLElement>('.zoom-rail')?.hidden).toBe(true);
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
    let frame: () => void = () => undefined;
    const approaching = vi.fn<() => Vector3 | null>(() => null);
    const layer = blackHoleDoor(
      left,
      vi.fn(),
    )({
      scene,
      camera,
      container,
      requestRender: vi.fn(),
      approaching,
      afterRender(run: () => void) {
        frame = run;
      },
    } as unknown as LayerHost<'approaching'>);
    return {
      layer,
      left,
      scene,
      rings,
      container,
      approaching,
      draw: () => {
        frame();
      },
    };
  }
  const hole = holes.find(({ key }) => key === 'gaia-bh15') ?? holes[0];
  if (hole === undefined) throw new Error('no black holes');
  const stage = () => document.querySelector<HTMLDialogElement>('.hole-stage');
  const there = vi.fn(() => true);
  beforeEach(() => {
    there.mockReturnValue(true);
  });
  const opacity = () => Number(stage()?.style.getPropertyValue('--neb-sky'));

  it('keeps the Galaxy in view through the approach, then flies into the full-size orbit', async () => {
    still = false;
    const { layer, scene, rings, container, draw, approaching } = door(true);
    // The Galaxy's own controls stay away until the trip is over (`milkyWay.css`).
    const travelling = () => container.classList.contains('hole-travelling');
    approaching.mockReturnValue(new Vector3());
    layer.update({ hole, jd: JD, there });
    await vi.dynamicImportSettled();
    draw();
    expect(stage()).toBeNull();
    approaching.mockReturnValue(null);
    draw();
    const field = stage()?.querySelector<HTMLElement>('.hole-field');
    expect(field?.style.transform).toBe('');
    expect(rings.parent).not.toBe(scene);
    expect(travelling()).toBe(true);
    resized.forEach((run) => {
      run();
    });
    await vi.advanceTimersByTimeAsync(800);
    const distance = () => stage()?.querySelector('.zoom-reading')?.textContent;
    const far = distance();
    expect(field?.style.transform).toBe('');
    expect(rings.parent?.position.length()).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(distance()).not.toBe(far);
    expect(rings.parent).toBe(scene);
    expect(travelling()).toBe(false);
    layer.update(null);
  });

  /** One flown into, all the way. */
  const entered = async () => {
    still = false;
    const opened = door(true);
    opened.layer.update({ hole, jd: JD, there });
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(1800);
    expect(opened.rings.parent).toBe(opened.scene);
    return opened;
  };

  it('flies back out to its ring when the view has left it', async () => {
    const { layer, left, scene, rings } = await entered();
    layer.update(null);
    expect(stage()).not.toBeNull();
    await vi.advanceTimersByTimeAsync(500);
    // The Galaxy moves back with it, as on the way in.
    expect(rings.parent).not.toBe(scene);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(1);
    await vi.advanceTimersByTimeAsync(700);
    expect(stage()).toBeNull();
    expect(rings.parent).toBe(scene);
    expect(left).not.toHaveBeenCalled();
  });

  it('fades into the camera’s own flight when the view has gone somewhere else', async () => {
    const { layer, scene, rings, container } = await entered();
    there.mockReturnValue(false);
    layer.update(null);
    await vi.advanceTimersByTimeAsync(500);
    expect(rings.parent).toBe(scene);
    expect(container.classList.contains('hole-travelling')).toBe(false);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(1);
    await vi.advanceTimersByTimeAsync(700);
    expect(stage()).toBeNull();
  });

  it('gives way on its way out to the next one opened', async () => {
    const { layer, left } = await entered();
    layer.update(null);
    await vi.advanceTimersByTimeAsync(300);
    layer.update({ hole, jd: JD, there });
    expect(stage()).toBeNull();
    await vi.dynamicImportSettled();
    expect(document.querySelectorAll('.hole-stage')).toHaveLength(1);
    layer.update(null);
    await vi.advanceTimersByTimeAsync(1800);
    expect(left).not.toHaveBeenCalled();
  });

  it.each([true, false])('opens and closes with the link, the Galaxy drawn: %s', async (seen) => {
    const { layer, left, scene, rings } = door(seen);
    layer.update({ hole, jd: JD, there });
    layer.update({ hole, jd: JD, there });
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
    layer.update({ hole, jd: JD, there });
    layer.update(null);
    await vi.dynamicImportSettled();
    expect(stage()).toBeNull();
    layer.update({ hole, jd: JD, there });
    await vi.dynamicImportSettled();
    stage()?.close();
    expect(left).toHaveBeenCalledOnce();
  });
});

describe('following the gas from a donor star', () => {
  const frames = (count: number) => {
    for (let k = 0; k < count; k += 1) vi.advanceTimersToNextFrame();
  };

  it('holds the stream in frame as time runs, then lets the star orbit and zooms to the shadow', () => {
    const { stage, press, scale, live, close } = open('v616-mon');
    expect(stage.textContent).not.toContain('plasma jets');
    expect(stage.textContent).toContain('5.9 solar masses · 35 km across the horizon');
    expect(stage.textContent).toContain('0.34 solar masses');
    expect(stage.textContent).toContain('same volume as the model star');
    const left = () => parseFloat(stage.querySelector<HTMLElement>('.donor')?.style.left ?? '');
    const start = left();
    expect(start).toBeGreaterThan(0);
    expect(stage.querySelector('.spot')?.hasAttribute('hidden')).toBe(false);
    // No player: nothing to scrub, and no length to get through.
    expect(stage.querySelector('footer input')).toBeNull();
    live().click();
    frames(120);
    expect(left()).toBeCloseTo(start, 4);
    live().click();
    expect(press('Orbit').getAttribute('aria-pressed')).toBe('true');
    expect(stage.querySelector('.spot')?.hasAttribute('hidden')).toBe(true);
    press('Shadow');
    expect(scale()).toBe('630 km');
    expect(stage.querySelector('.binary-caption')?.textContent).toContain('370 times a second');
    press('Gas stream');
    press('Activity of the hot spot · Seen');
    expect(stage.querySelector('.grade-note')?.textContent).toContain('hydrogen');
    close();
  });

  it('uses the shorter orbit and the evidence for XTE J1118+480', () => {
    const { stage, press, scale, live, close } = open('xte-j1118');
    expect(stage.querySelector('.binary-evidence')).toBeNull();
    const caption = () => stage.querySelector('.binary-caption')?.textContent;
    const note = () => stage.querySelector('.grade-note')?.textContent;
    expect(stage.textContent).toContain('6.9–8.2 solar masses · 41–48 km across the horizon');
    expect(stage.textContent).toContain('0.17–0.2 solar masses');
    expect(caption()).toContain('falls for about 70 minutes');
    expect(live().textContent).toContain('Time stopped');
    live().click();
    expect(live().textContent).toContain('Sped up 490 times');
    press('Orbit');
    expect(caption()).toContain('4 hours 5 minutes');
    press('Inner disc');
    expect(live().textContent).toContain('Real time');
    press('Shadow');
    expect(scale()).toBe('810 km');
    expect(caption()).toContain('290 times a second');
    press('Gas stream');
    press('Activity of the hot spot · Seen');
    expect(note()).toContain('hydrogen, helium and calcium');
    press('Angle of its orbit’s lean · Worked out');
    expect(note()).toContain('68° to 79°');
    press('Motion of the gas · Modelled');
    expect(note()).toContain('470 km/s');
    expect(note()).toContain('70 to 80%');
    expect(note()).toContain('rim at 75%');
    close();
  });

  it('slows time on the way in, and always says how fast it passes', () => {
    const { stage, press, live, close } = open('v616-mon');
    const caption = () => stage.querySelector('.binary-caption')?.textContent;
    live().click();
    expect(live().textContent).toBe('Sped up 930 times16 minutes pass every second');
    expect(caption()).toContain('falls for about 2 hours');
    press('Orbit');
    press('+');
    expect(caption()).toMatch(/^Gas at the rim of the disc goes round the black hole every 2.3 h/);
    press('Inner disc');
    expect(live().textContent).toBe('Real timeAs fast as it really goes');
    expect(caption()).toMatch(/^Gas at the edge of this view goes round .* every 20 seconds/);
    press('Shadow');
    expect(live().textContent).toBe('Slowed 400 times6.7 minutes to show 1 second');
    close();
  });

  it('runs by itself unless reduced motion is requested, stops when pressed and on exit', () => {
    const { live: asked, close: leave } = open('v616-mon');
    expect(asked().textContent).toBe('Time stoppedPress to let it run');
    leave();
    still = false;
    const { live, close } = open('v616-mon');
    const drawn = () => gpu.draw.mock.calls.length;
    expect(live().title).toBe('Stop time');
    let before = drawn();
    frames(12);
    expect(drawn()).toBeGreaterThan(before);
    live().click();
    expect(live().textContent).toBe('Time stoppedPress to let it run');
    frames(2);
    before = drawn();
    frames(12);
    expect(drawn()).toBe(before);
    live().click();
    frames(12);
    expect(drawn()).toBeGreaterThan(before);
    close();
    before = drawn();
    frames(12);
    expect(drawn()).toBe(before);
  });
});

describe('MAXI J1820+070 in outburst', () => {
  it('connects the optical periods, impact power and spin prediction to their papers', () => {
    const { stage, close } = open('maxi-j1820');
    const panel = stage.querySelector('.binary-evidence details:last-child');
    const trial = panel?.querySelector('input');
    if (!panel || !trial) throw new Error('missing MAXI evidence');
    expect(panel.querySelector('summary')?.textContent).toBe('Observations & maths');
    expect(panel.textContent).toContain('(0.703 − 0.68549) / 0.68549 ≈ 2.6%');
    expect(panel.textContent).toContain('4 × 10³² erg/s');
    expect(panel.textContent).toContain('q = 0.072 ± 0.012');
    expect(panel.textContent).toContain('q ≈ 0.065');
    expect([...panel.querySelectorAll('a')].map((a) => a.href)).toEqual([
      'https://doi.org/10.1093/mnras/stab3033',
      'https://arxiv.org/pdf/2108.05447#page=4',
      'https://arxiv.org/pdf/2108.05447#page=6',
      'https://arxiv.org/pdf/2108.05447#page=11',
      'https://doi.org/10.3847/2041-8213/ab863a',
      'https://doi.org/10.3847/2041-8213/ab39df',
      'https://doi.org/10.1086/160960',
      'https://arxiv.org/pdf/2003.02360#page=3',
    ]);
    const prediction = () => panel.querySelector('output')?.textContent;
    expect(prediction()).toContain('84 km/s');
    for (const [value, speed] of [
      [trial.min, '68 km/s'],
      [trial.max, '99 km/s'],
    ] as const) {
      trial.value = value;
      trial.dispatchEvent(new Event('input'));
      expect(prediction()).toContain(speed);
    }
    close();
  });

  it('keeps the launch distinct from the four Chandra detections, even when motion is reduced', () => {
    const { stage, press, live, close } = open('maxi-j1820');
    expect(stage.querySelector('.binary-caption')?.textContent).toContain('Roche lobe overflow');
    const overflow = stage.querySelector<HTMLElement>('.binary-caption .term');
    expect(overflow?.textContent).toBe('Roche lobe overflow');
    overflow?.click();
    expect(stage.querySelector('.term-tip')?.textContent).toContain('inner Lagrange point');
    overflow?.click();
    expect(stage.textContent).toContain('ASASSN-18ey');
    expect(stage.textContent).not.toContain('Hot spot');
    expect(live().title).toBe('Let time run');
    const scene = gpu.draw.mock.lastCall?.[0] as Scene;
    const screen = scene.children[0] as Three.Mesh<Three.PlaneGeometry, Three.ShaderMaterial>;
    expect(screen.material.defines).toEqual({ FLOW_DISC: 1, OUTBURST: 1, OVERFLOW: 1 });
    expect(screen.material.uniforms['trail']?.value).toBeInstanceOf(Float32Array);
    press('Activity of the gas stream · Modelled');
    expect(stage.querySelector('.grade-note')?.textContent).toContain('narrow neck');
    expect(stage.querySelector('.grade-note')?.querySelectorAll('a')[1]?.href).toBe(
      'https://doi.org/10.1093/mnras/stab3033',
    );
    press('Motion of the plasma jets · Seen');
    expect(stage.querySelector<HTMLAnchorElement>('.grade-note a')?.href).toBe(
      'https://doi.org/10.3847/2041-8213/ab88b6',
    );
    press('Orbit');
    expect(stage.textContent).toContain('small star feeds');
    press('Launch');
    expect(stage.textContent).toContain('7 July 2018');
    press('Gas stream');
    expect(stage.querySelector('.binary-caption')?.textContent).toContain('Roche lobe overflow');
    press('Chandra X-rays');
    const readings = () =>
      [...stage.querySelectorAll('.xray-knot:not([hidden]) b')].map((b) => b.textContent);
    vi.advanceTimersByTime(4000);
    expect(readings()).toEqual(['4.27″', '8.81″']);
    expect(stage.querySelector('.xray-knot.resolved')?.textContent).toContain('South');
    press('4–5 Feb 2019');
    expect(stage.querySelector('.xray-knot.resolved')).toBeNull();
    expect(readings()).toEqual(['6.57″', '12.82″']);
    press('24 May 2019');
    expect(readings()).toEqual(['9.02″']);
    expect(stage.textContent).toContain('too faint to detect');
    press('11 Jun 2019');
    expect(readings()).toEqual(['9.85″']);
    press('Replay');
    expect(readings()).toEqual(['4.27″', '8.81″']);
    vi.advanceTimersByTime(4400);
    expect(readings()).toEqual(['', '']);
    expect(stage.textContent).toContain('Between observations');
    press('Pause');
    vi.advanceTimersByTime(1500);
    expect(readings()).toEqual(['', '']);
    press('Play');
    vi.advanceTimersByTime(6500);
    expect(readings()).toEqual(['']);
    vi.advanceTimersByTime(8000);
    expect(readings()).toEqual(['9.85″']);
    press('Back to close-up');
    expect(live().title).toBe('Let time run');
    expect(stage.querySelector('.xray-replay')?.hasAttribute('hidden')).toBe(true);
    close();
  });

  it('scrubs elapsed days and compares with coasting only while a jet is tracked', () => {
    const { stage, press, close } = open('maxi-j1820');
    press('Chandra X-rays');
    const slider = stage.querySelector<HTMLInputElement>('.xray-time input');
    if (!slider) throw new Error('missing time control');
    const seek = (day: number) => {
      slider.value = String(day);
      slider.dispatchEvent(new Event('input'));
    };
    const rings = () => stage.querySelectorAll('.comparing .xray-coast:not([hidden])').length;
    expect(slider.max).toBe('210');
    expect(rings()).toBe(0);
    press('Play');
    seek(83);
    expect(slider.getAttribute('aria-valuetext')).toBe('Day 83 · Observed position');
    const compare = press('Compare speeds');
    expect(rings()).toBe(2);
    expect(stage.textContent).toContain('0.60 ly');
    expect(stage.textContent).toContain('0.33 light-years');
    seek(84);
    expect(slider.getAttribute('aria-valuetext')).toContain('Interpolated');
    expect(stage.textContent).toContain('estimated positions');
    expect(rings()).toBe(1);
    press('Play');
    vi.advanceTimersByTime(1000);
    expect(Number(slider.value)).toBeCloseTo(114, 0);
    seek(210);
    expect(stage.textContent).toContain('northern knot trails its ring by about 0.11 light-years');
    compare.click();
    expect(compare.getAttribute('aria-pressed')).toBe('false');
    expect(stage.textContent).toContain('shock waves');
    seek(192);
    expect(stage.textContent).toContain('six X-ray photons');
    close();
  });

  it('suspends the launch clock for X-rays and resumes it on return', () => {
    still = false;
    const { press, close, stage } = open('maxi-j1820');
    const scene = gpu.draw.mock.lastCall?.[0] as Scene;
    const screen = scene.children[0] as Three.Mesh<Three.PlaneGeometry, Three.ShaderMaterial>;
    const watched = () => screen.material.uniforms['watched']?.value as number;
    vi.advanceTimersByTime(300);
    press('Chandra X-rays');
    const paused = watched();
    expect(paused).toBeGreaterThan(0);
    vi.advanceTimersByTime(7000);
    expect(stage.querySelector('.xray-controls [aria-pressed=true]')?.textContent).toBe(
      '4–5 Feb 2019',
    );
    expect(watched()).toBe(paused);
    press('Back to close-up');
    vi.advanceTimersByTime(200);
    expect(watched()).toBeGreaterThan(paused);
    press('Chandra X-rays');
    close();
    vi.advanceTimersByTime(4000);
    expect(stage.querySelector('.xray-controls [aria-pressed=true]')?.textContent).toBe(
      '13–14 Nov 2018',
    );
  });
});
