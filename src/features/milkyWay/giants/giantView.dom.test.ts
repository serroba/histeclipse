// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { beforeEach, expect, it, vi } from 'vitest';
import { equatorial, type Projection } from '../../../globe/galaxyProjection';
import type { LayerHost } from '../../../globe/layerHost';
import { famousCloseTarget } from '../closeTargets';
import { famousByKey, famousDistanceMly } from '../famousObjects';
import { RADII_PER_LIGHT_YEAR } from '../galaxyViews';
import { type GiantNow, giantPass } from './giantPass';
import { GIANT_WAYS, giantStop } from './giantStretches';
import { giantView } from './giantView';

vi.mock('./giantPass', () => ({ giantPass: vi.fn() }));

const draw = vi.fn<(now: GiantNow) => number>();
const dispose = vi.fn();
const motion = { still: false };

beforeEach(() => {
  vi.clearAllMocks();
  motion.still = false;
  draw.mockImplementation(({ wide }) => (wide < 1e6 ? 1 : 0.2));
  vi.mocked(giantPass).mockReturnValue({ draw, dispose });
  vi.stubGlobal('matchMedia', () => ({ matches: motion.still }));
});

const TON = 'famous-ton-618';
const PHOENIX = 'famous-phoenix-a';

/** A view of it `wide` light-years across its narrower side. */
function viewOf(key: string, wide: number, looking = 1): Projection {
  const item = famousByKey(key);
  if (!item) throw new Error(key);
  const distance = famousDistanceMly(item);
  const place = equatorial(item.ra, item.dec, distance);
  const off = (wide * 1e-6) / (2 * Math.tan(Math.PI / 9));
  const eye = place.clone().multiplyScalar(1 - off / distance);
  const camera = new PerspectiveCamera(40, 2, 1e-16, 1e6);
  camera.up.set(0, 0, 1);
  camera.lookAt(place.clone().sub(eye).multiplyScalar(looking));
  camera.updateMatrixWorld();
  const matrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  return { matrix, eye, width: 1280, height: 640 } as unknown as Projection;
}

function setup() {
  const container = document.createElement('div');
  const notes = document.createElement('div');
  notes.append(document.createElement('p'));
  const zoomTo = vi.fn();
  const requestRender = vi.fn();
  let now = 0;
  const frames: ((now: number) => void)[] = [];
  const scheduler = {
    now: () => now,
    request: (run: (now: number) => void) => frames.push(run),
    cancel: () => frames.splice(0),
  };
  const host = { container, requestRender } as unknown as LayerHost;
  const view = giantView(host, { zoomTo }, notes, scheduler);
  const tick = (seconds: number) => {
    now += 1000 * seconds;
    for (const run of frames.splice(0)) run(now);
  };
  const story = () => notes.querySelector<HTMLElement>('.heart-story');
  return { container, notes, zoomTo, requestRender, view, tick, frames, story };
}

it('draws nothing of what is no giant, or is not near, or is behind', () => {
  const { view, story, container } = setup();
  expect(view.draw(viewOf(TON, 24), null)).toBe(0);
  expect(view.draw(viewOf(TON, 24), 'famous-oj-287')).toBe(0);
  expect(giantPass).not.toHaveBeenCalled();
  expect(view.draw(viewOf(TON, 2e7), TON)).toBe(0);
  expect(view.draw(viewOf(TON, 24, -1), TON)).toBe(0);
  expect(draw).not.toHaveBeenCalled();
  expect(story()?.hidden).toBe(true);
  expect(container.dataset['heart']).toBeUndefined();
});

it('tells each stretch first in the corner, and hides what is behind the model', () => {
  const { view, container, notes, story } = setup();
  expect(view.draw(viewOf(TON, 6e6), TON)).toBe(0.2);
  expect(container.dataset['heart']).toBeUndefined();
  expect(container.hasAttribute('data-modelled')).toBe(false);
  for (const { id, stop, title } of GIANT_WAYS['ton-618'] ?? []) {
    expect(view.draw(viewOf(TON, stop), TON)).toBe(1);
    expect(container.dataset['heart']).toBe(id);
    expect(story()?.querySelector('h3')?.textContent).toBe(title);
    expect(container.hasAttribute('data-modelled')).toBe(true);
  }
  expect(notes.firstElementChild).toBe(story());
  expect(giantPass).toHaveBeenCalledOnce();
  // On to another, whose own story takes the corner.
  view.draw(viewOf(PHOENIX, 62), PHOENIX);
  expect(container.dataset['heart']).toBe('dust');
  expect([...notes.querySelectorAll<HTMLElement>('.heart-story')].map((s) => s.hidden)).toEqual([
    false,
    true,
  ]);
  view.leave();
  expect(container.dataset['heart']).toBeUndefined();
  expect(container.hasAttribute('data-modelled')).toBe(false);
  expect(story()?.hidden).toBe(true);
});

it('keeps its gas going round by itself, at the pace the story says', () => {
  const { view, tick, requestRender, story } = setup();
  const near = viewOf(TON, 0.46);
  view.draw(near, TON);
  expect(draw.mock.lastCall?.[0]).toMatchObject({ years: 0, turned: 0, billion: 66 });
  tick(0.1);
  expect(requestRender).toHaveBeenCalledOnce();
  view.draw(near, TON);
  const moved = draw.mock.lastCall?.[0];
  expect(story()?.textContent).toContain('1 second here is about 20 days');
  expect((moved?.years ?? 0) * 365.25).toBeCloseTo(2.2, 0);
  expect(moved?.turned).toBeGreaterThan(0);
  expect(moved?.turned).toBeLessThanOrEqual(0.0901);
  // A frame late by minutes does not throw all of it round.
  tick(300);
  view.draw(near, TON);
  expect((draw.mock.lastCall?.[0].years ?? 0) / (moved?.years ?? 1)).toBeCloseTo(3);
});

it('keeps still, and says no pace, when asked for less motion', () => {
  motion.still = true;
  const { view, frames, story } = setup();
  view.draw(viewOf(TON, 0.46), TON);
  expect(frames).toHaveLength(0);
  expect(story()?.textContent).not.toContain('1 second here');
});

it('goes to each stop and back out, and draws the mass picked', () => {
  const { view, zoomTo, story, requestRender, notes } = setup();
  const near = viewOf(TON, 0.46);
  const button = (text: string) => {
    const found = [...notes.querySelectorAll('button')].find((b) => b.textContent === text);
    if (!found) throw new Error(text);
    return found;
  };
  view.draw(near, TON);
  button('41').click();
  expect(requestRender).toHaveBeenCalledOnce();
  view.draw(near, TON);
  expect(draw.mock.lastCall?.[0].billion).toBe(41);
  view.draw(viewOf(TON, 24), TON);
  button('Black hole →').click();
  expect(zoomTo).toHaveBeenLastCalledWith(giantStop(0.46));
  button('← All the way out').click();
  const item = famousByKey(TON);
  if (!item) throw new Error(TON);
  expect(zoomTo).toHaveBeenLastCalledWith(
    famousCloseTarget(item).standOff * 1e6 * RADII_PER_LIGHT_YEAR,
  );
  expect(story()?.hidden).toBe(false);
});

it('leads in from the card of a giant alone, and lets go of all it made', () => {
  const { view, zoomTo, story } = setup();
  expect(view.entrance('oj-287')).toBeNull();
  view.entrance('ton-618')?.querySelector('button')?.click();
  expect(zoomTo).toHaveBeenLastCalledWith(giantStop(0.46));
  view.draw(viewOf(TON, 24), TON);
  view.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  expect(story()).toBeNull();
});
