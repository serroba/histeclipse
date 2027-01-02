// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import depths from '../../../public/data/figure-depths.json';
import sky from '../../../public/data/sky.json';
import names from '../../../public/data/star-names.json';
import { depthTable, type FigureDepths } from '../../data/figureDepths';
import type { Sky } from '../../data/sky';
import type { StarNames } from '../../data/starNames';
import type { CultureIndex } from '../../data/skyCultures';
import { defaultViewState, momentJulianDay } from '../../state/viewState';
import { takeStar } from '../../ui/starArrival';
import { exploreFigure } from './figureExplorer';
import { modernFigure, cultureFigure, type FigureInSpace } from './figureInSpace';
import { Vector3, Quaternion } from 'three';
import { holdSky } from '../../ui/skyDeparture';
import { approachCamera } from './figureCamera';
import { R0_KPC, Z_SUN_PC } from '../../astro/milkyWay';
import { figureProjection, galaxyToSky } from './figureProjection';

function required<T>(value: T | null | undefined): T {
  if (value === undefined || value === null) throw new Error('Missing figure fixture');
  return value;
}

const table = depthTable(depths as unknown as FigureDepths);
const state = {
  ...defaultViewState(new Date('2026-01-15T13:00:00Z')),
  constellation: 'Ori',
  location: { latitude: -33.87, longitude: 151.21 },
};
const orion = required(modernFigure(sky as Sky, 'Ori', table));
const historical = import.meta.glob<CultureIndex>('../../../public/skycultures/*/index.json', {
  eager: true,
  import: 'default',
});

function check(figure: FigureInSpace) {
  const project = figureProjection(figure, [0, 0, 1]);
  for (const [w, h] of [
    [300, 510],
    [720, 260],
  ] as const) {
    for (const angle of [0, 1, 30, 60, 90, 120, 150, 180]) {
      const dots = project(angle, w, h).stars;
      if (
        dots.size !== figure.stars.length ||
        [...dots.values()].some(({ x, y }) => !(x >= 24 && x <= w - 24 && y >= 24 && y <= h - 24))
      )
        throw new Error('Off screen: ' + figure.name);
    }
  }
}

it('keeps every measured figure inside its field on tall and wide screens', () => {
  const ids = new Set(sky.constellations.map((f) => f.id));
  expect(ids.size).toBe(88);

  for (const id of ids) check(required(modernFigure(sky as Sky, id, table)));
  expect(Object.keys(historical)).toHaveLength(7);
  let drawn = 0;
  for (const file of Object.values(historical)) {
    for (const { id } of file.constellations) {
      const figure = cultureFigure(file, id.slice(id.lastIndexOf(' ') + 1), table);
      if (!figure) continue;
      drawn++;
      check(figure);
    }
  }
  expect(drawn).toBe(602);
});

it('separates two stars along one sightline, including at the zenith', () => {
  for (const axis of [
    [1, 0, 0],
    [0, 0, 1],
  ] as const) {
    const stars = [1, 2].map((hip) => ({
      ...required(orion.stars[0]),
      hip,
      lightYears: hip,
      position: axis.map((x) => x * hip) as [number, number, number],
    }));
    const project = figureProjection({ ...orion, stars }, axis);
    const earth = project(0, 400, 500).stars;
    expect(earth.get(1)).toEqual(earth.get(2));
    const side = project(90, 400, 500).stars;
    expect(required(side.get(1)).x).toBeLessThan(required(side.get(2)).x);
    expect(required(side.get(1)).y).toBeGreaterThan(required(side.get(2)).y);
  }
});

/** Open Orion; `arrived` ends the flight in from the sky. */
function open(arrived = true) {
  const go = { sky: vi.fn(), visit: vi.fn(), beside: vi.fn() };
  const { close, leave } = exploreFigure(
    orion,
    state,
    momentJulianDay(state.time),
    names as unknown as StarNames,
    {
      ...go,
      request: vi.fn(),
      load: () => Promise.resolve(null),
      gaia: () => Promise.resolve(null),
    },
  );
  const dialog = required(document.querySelector<HTMLDialogElement>('.figure-explorer'));
  const field = required(dialog.querySelector<HTMLElement>('.figure-field'));
  Object.defineProperties(field, { clientWidth: { value: 330 }, clientHeight: { value: 430 } });
  const slider = required(dialog.querySelector('input'));
  function move(value: string) {
    slider.value = value;
    slider.dispatchEvent(new Event('input'));
  }
  if (arrived) move('0');
  const click = (selector: string) => {
    required(dialog.querySelector<HTMLButtonElement>(selector)).click();
  };
  return { go, dialog, field, slider, move, close, leave, click };
}

it('visits estimated and measured landmarks by HIP without hiding uncertainty', () => {
  const { go, dialog, field, move, close, click } = open();
  expect(dialog.querySelectorAll('.is-belt')).toHaveLength(3);
  click('[aria-label^="Betelgeuse,"]');
  expect(dialog.querySelector('.figure-info')?.textContent).toContain('roughly');
  click('.figure-info button');
  expect(go.visit).toHaveBeenCalledWith('27989~star');
  click('[aria-label="Clear selection"]');
  move('67');
  click('[aria-label^="Rigel,"]');
  click('.figure-info button');
  expect(go.visit).toHaveBeenCalledWith('24436~star');
  expect(takeStar(document)).toBeDefined();
  click('[aria-label="Clear selection"]');
  field.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0 }));
  expect(dialog.querySelector('.figure-info')?.hasAttribute('hidden')).toBe(true);
  const label = required(dialog.querySelector<HTMLElement>('[aria-label^="Rigel,"]'));
  const [x, y] = required(label.style.transform.match(/[0-9.]+/g)).map(Number);
  field.dispatchEvent(new MouseEvent('click', { clientX: required(x), clientY: required(y) }));
  expect(dialog.querySelector('.figure-info strong')?.textContent).toBe('Rigel');
  dialog.dispatchEvent(new KeyboardEvent('keydown'));
  close();
  expect(dialog.isConnected).toBe(false);
});

it('lets a slider interrupt a turn and respects reduced motion', () => {
  const { slider, click, move, close } = open();
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(33);
  click('[data-stop="90"]');
  frames.mock.calls[0]?.[0](performance.now() + 800);
  expect(slider.valueAsNumber).toBeGreaterThan(0);
  click('[data-stop="180"]');
  move('26');
  expect(slider.value).toBe('26');
  frames.mockRestore();
  const media = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  click('[data-stop="0"]');
  expect(slider.value).toBe('0');
  click('[data-stop="90"]');
  expect(slider.value).toBe('90');
  media.mockRestore();
  close();
});

it('puts the Sun in the same place in the disc model and measured catalogue', () => {
  const sun = new Vector3(0, R0_KPC, Z_SUN_PC.value / 1000).applyMatrix4(galaxyToSky);
  expect(sun.length()).toBeLessThan(0.001);
  const project = figureProjection(orion, [0, 0, 1]);
  const wide = project(180, 330, 430);
  expect(wide.core.x).toBeCloseTo(165);
  expect(wide.core.y).toBeCloseTo(215);
  expect(wide.sun.y).toBeGreaterThan(wide.core.y);
  expect(wide.grouped).toBe(true);
  expect(project(90, 330, 430).grouped).toBe(false);
});

it('orbits on drag and groups a selected star on pinch without losing it on return', () => {
  const { field, click, move, slider, close } = open();
  field.setPointerCapture = vi.fn();
  const send = (kind: string, pointerId: number, clientX: number) =>
    field.dispatchEvent(new PointerEvent('pointer' + kind, { pointerId, clientX }));
  click('[aria-label^="Betelgeuse,"]');
  move('90');
  const star = required(field.querySelector<HTMLElement>('[aria-pressed="true"]'));
  const before = star.style.transform;
  send('down', 1, 20);
  send('move', 1, 22);
  expect(star.style.transform).toBe(before);
  send('move', 1, 76);
  expect(star.style.transform).not.toBe(before);
  const rotated = star.style.transform;
  send('down', 2, 300);
  send('move', 2, 100);
  send('up', 1, 76);
  send('cancel', 2, 100);
  expect(slider.valueAsNumber).toBeGreaterThan(180);
  expect(required(field.querySelector('.figure-locator')).textContent).toBe('Milky Way');
  move('180');
  expect(star.hidden).toBe(true);
  const locator = required(field.querySelector<HTMLElement>('.figure-locator'));
  expect(locator.textContent).toBe('Betelgeuse');
  field.dispatchEvent(new WheelEvent('wheel', { deltaY: -30, deltaMode: 1 }));
  expect(slider.value).toBe('90');
  expect(star.hidden).toBe(false);
  expect(star.style.transform).toBe(rotated);
  close();
});

it('suppresses a tap after dragging off a star and lets the unselected marker return to 3D', () => {
  const { field, slider, close, click, dialog } = open();
  field.setPointerCapture = vi.fn();
  const star = required(field.querySelector<HTMLElement>('[aria-label^="Rigel,"]'));
  const event = (type: string, clientX: number) =>
    new PointerEvent(type, { bubbles: true, pointerId: 7, clientX });
  star.dispatchEvent(event('pointerdown', 120));
  field.dispatchEvent(event('pointermove', 70));
  star.dispatchEvent(event('lostpointercapture', 70));
  field.dispatchEvent(event('lostpointercapture', 70));
  field.dispatchEvent(event('pointermove', 150));
  star.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  expect(dialog.querySelector('.figure-info strong')).toBeNull();
  expect(slider.value).toBe('0');
  field.dispatchEvent(new WheelEvent('wheel', { deltaY: 1385 }));
  expect(field.querySelector('.figure-locator')?.textContent).toBe('Orion');
  const media = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  click('.figure-locator');
  expect(slider.value).toBe('90');
  media.mockRestore();
  click('[aria-label^="HIP "]');
  expect(dialog.querySelector('.figure-info button')?.textContent).toBe('×');
  close();
});

it('matches the selected point and observer at both ends of a flight even after orbiting', () => {
  const star = required(orion.stars.find((s) => s.hip === 27989));
  const project = figureProjection(orion, [0, 0, 1]);
  const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.54);
  const box = new DOMRect(16, 120, 360, 528);
  const current = required(project(90, 360, 528, spin).stars.get(star.hip));
  const to = { x: 196, y: 420 };
  const frame = (t: number) =>
    project(90, 360, 528, spin, { move: approachCamera(star, t, to), box });
  expect(required(frame(0).stars.get(star.hip)).x).toBeCloseTo(current.x);
  for (const t of [0.4, 0.8, 1]) {
    const point = required(frame(t).stars.get(star.hip));
    expect(point.x).toBeCloseTo(180);
    expect(point.y).toBeCloseTo(300);
  }
  const pose = { ...to, lightYears: 1500, rotation: new Quaternion(), scale: 620 };
  const far = project(90, 360, 528, spin, { move: approachCamera(star, 1, pose, pose), box });
  expect(new Vector3(...star.position).applyMatrix4(far.view).z).toBeCloseTo(-1500);
  expect(far.scale).toBeCloseTo(620);
});

it('holds the sky through entry, follows a wheel zoom and reverses through the original observer', () => {
  vi.useFakeTimers();
  const sky = {
    release: vi.fn(),
    restore: vi.fn(),
    box: new DOMRect(0, 0, 390, 840),
    top: 80,
    bottom: 160,
  };
  holdSky(document, sky);
  const { field, move, click, go, close, dialog } = open();
  vi.advanceTimersByTime(920);
  expect(sky.release).toHaveBeenCalledOnce();
  move('90');
  click('[aria-label^="Betelgeuse,"]');
  const zoom = (deltaY: number) => field.dispatchEvent(new WheelEvent('wheel', { deltaY }));
  zoom(-20);
  expect(go.visit).not.toHaveBeenCalled();
  zoom(-160);
  expect(go.visit).toHaveBeenCalledOnce();
  const track = required(takeStar(document)?.track);
  track.draw(0.6, 8);
  expect(dialog.classList.contains('in-flight')).toBe(true);
  track.returnToFigure();
  vi.advanceTimersByTime(820);
  expect(dialog.classList.contains('in-flight')).toBe(false);
  track.draw(1, 15);
  track.returnToFigure({
    lightYears: 1250,
    x: 190,
    y: 300,
    scale: 400,
    rotation: new Quaternion(),
  });
  field.dispatchEvent(new Event('input', { bubbles: true }));
  expect(dialog.classList.contains('in-flight')).toBe(false);
  click('header button');
  vi.advanceTimersByTime(1500);
  expect(sky.restore).toHaveBeenCalledOnce();
  expect(go.sky).not.toHaveBeenCalled();
  vi.advanceTimersByTime(900);
  expect(go.sky).toHaveBeenCalledOnce();
  close();
  track.returnToFigure();
  vi.useRealTimers();
});

it('flies back to the sky on Escape as its button does, from wherever it is', () => {
  vi.useFakeTimers();
  const sky = {
    release: vi.fn(),
    restore: vi.fn(),
    box: new DOMRect(0, 0, 390, 840),
    top: 80,
    bottom: 160,
  };
  const escape = (dialog: HTMLElement) => {
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
  };
  holdSky(document, sky);
  const { dialog, move, go, close } = open();
  vi.advanceTimersByTime(920);
  move('90');
  // A star visited from it is over it, and has the Escape to itself.
  const star = document.createElement('dialog');
  star.className = 'exo-stage';
  star.setAttribute('open', '');
  document.body.append(star);
  escape(dialog);
  vi.advanceTimersByTime(3000);
  expect(go.sky).not.toHaveBeenCalled();
  star.remove();
  escape(dialog);
  vi.advanceTimersByTime(1500);
  expect(sky.restore).toHaveBeenCalledOnce();
  expect(go.sky).not.toHaveBeenCalled();
  vi.advanceTimersByTime(900);
  expect(go.sky).toHaveBeenCalledOnce();
  close();

  // On the way in it turns round where it is, and a second Escape changes nothing.
  holdSky(document, sky);
  const entering = open(false);
  vi.advanceTimersByTime(200);
  const seen = () => Number(entering.dialog.style.opacity);
  const before = seen();
  expect(before).toBeGreaterThan(0);
  expect(before).toBeLessThan(1);
  escape(entering.dialog);
  expect(seen()).toBeCloseTo(before, 1);
  vi.advanceTimersByTime(60);
  const during = seen();
  expect(during).toBeLessThan(before);
  escape(entering.dialog);
  expect(seen()).toBeLessThanOrEqual(during);
  vi.advanceTimersByTime(400);
  expect(entering.go.sky).toHaveBeenCalledOnce();
  entering.close();
  vi.useRealTimers();
});

it('flies out over the sky when Back has shown it already, and only then closes', () => {
  vi.useFakeTimers();
  const sky = {
    release: vi.fn(),
    restore: vi.fn(),
    box: new DOMRect(0, 0, 390, 840),
    top: 80,
    bottom: 160,
  };
  const opacity = ({ dialog }: ReturnType<typeof open>) => Number(dialog.style.opacity || 1);
  holdSky(document, sky);
  const held = open();
  vi.advanceTimersByTime(920);
  held.leave();
  expect(held.dialog.isConnected).toBe(true);
  // No tap can stop it half-way, over a view that has gone.
  expect(held.dialog.inert).toBe(true);
  vi.advanceTimersByTime(600);
  expect(opacity(held)).toBeLessThan(1);
  // Escape on the way out changes nothing: it is the same way.
  held.dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
  vi.advanceTimersByTime(300);
  expect(held.dialog.isConnected).toBe(false);
  expect(sky.release).toHaveBeenCalled();
  expect(held.go.sky).not.toHaveBeenCalled();
  held.close();

  // Flown out already, as its button does, it closes with nothing more to see.
  holdSky(document, sky);
  const flown = open();
  flown.go.sky.mockImplementation(flown.leave);
  flown.click('header button');
  vi.advanceTimersByTime(900);
  expect(flown.go.sky).toHaveBeenCalledOnce();
  expect(flown.dialog.isConnected).toBe(false);

  // Come to by a link, there is no sky to fly back to: it fades over it.
  const linked = open();
  linked.leave();
  vi.advanceTimersByTime(200);
  expect(opacity(linked)).toBeGreaterThan(0);
  expect(opacity(linked)).toBeLessThan(1);
  vi.advanceTimersByTime(200);
  expect(linked.dialog.isConnected).toBe(false);
  vi.useRealTimers();
});

it('returns to individual stars before visiting a galactic marker and respects reduced motion', () => {
  const media = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  const { field, dialog, move, slider, click, go, close } = open();
  field.dispatchEvent(new WheelEvent('wheel', { deltaY: -180 }));
  expect(go.visit).not.toHaveBeenCalled();
  click('[aria-label^="Rigel,"]');
  move('180');
  click('.figure-info button');
  expect(slider.value).toBe('90');
  expect(go.visit).toHaveBeenCalledOnce();
  const track = required(takeStar(document)?.track);
  track.draw(1, 18, 'orange');
  expect(field.style.getPropertyValue('--destination')).toBe('orange');
  track.returnToFigure();
  expect(dialog.classList.contains('in-flight')).toBe(false);
  move('0');
  click('header button');
  expect(go.sky).toHaveBeenCalledOnce();
  close();
  media.mockRestore();
});
