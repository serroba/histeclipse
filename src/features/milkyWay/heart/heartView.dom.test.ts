// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { equatorial, type Projection } from '../../../globe/galaxyProjection';
import type { LayerHost } from '../../../globe/layerHost';
import { NEIGHBOURS } from '../neighbours';
import { heartStop } from './heartStop';
import { heartView } from './heartView';
import { M87_NUCLEUS, standOffFor } from './m87Pictures';
import { M87_WAY_IN } from './m87Story';
import { nestPass, type Sheet } from './nestPass';

vi.mock('./nestPass', () => ({ nestPass: vi.fn() }));

const DISTANCE = NEIGHBOURS.find(({ id }) => id === 'm87')?.distanceMly ?? 0;
const nucleus = equatorial(M87_NUCLEUS.ra, M87_NUCLEUS.dec, DISTANCE);
const MICROARCSEC = Math.PI / 648_000e6;
/** CSS pixels a million light-years is across, in the views here. */
const SCALE = 1e12;

const draw = vi.fn<(view: Projection, sheets: readonly Sheet[]) => number>();
const dispose = vi.fn();

beforeEach(() => {
  draw.mockReset();
  draw.mockImplementation((_, sheets) => Math.max(...sheets.map(({ weight }) => weight)));
  dispose.mockReset();
  vi.mocked(nestPass).mockReturnValue({ draw, dispose });
});

/** A view of M87's nucleus, `across` arcseconds wide. */
function viewOf(across: number, inFront = true): Projection {
  const eye = nucleus.clone().multiplyScalar(1 - standOffFor(across, DISTANCE) / DISTANCE);
  const project = () => (inFront ? { x: 320, y: 180, scale: SCALE } : null);
  return { eye, stretch: 1, project } as unknown as Projection;
}

function setup() {
  const container = document.createElement('div');
  const zoomTo = vi.fn();
  const invalidate = vi.fn();
  const heart = heartView({ container } as unknown as LayerHost, { zoomTo }, invalidate);
  const arc = vi.fn();
  const addColorStop = vi.fn<(at: number, colour: string) => void>();
  const pen = {
    beginPath: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    arc,
    createRadialGradient: () => ({ addColorStop }),
  };
  const ctx = pen as unknown as CanvasRenderingContext2D;
  return { container, zoomTo, invalidate, heart, pen, arc, addColorStop, ctx };
}

it('tells nothing of a galaxy not gone to, nor of the whole of it', () => {
  const { container, heart } = setup();
  expect(heart.draw(viewOf(0.0001), false)).toBe(0);
  expect(draw).not.toHaveBeenCalled();
  expect(heart.story.hidden).toBe(true);
  expect(heart.draw(viewOf(116), true)).toBe(1);
  expect(heart.story.hidden).toBe(true);
  expect(container.dataset['pictureInSpace']).toBe('m87');
  expect(container.dataset['heart']).toBeUndefined();
});

it('shows the clearest picture of each stretch, and names it and the stretch', () => {
  const { container, heart } = setup();
  const seen = M87_WAY_IN.map(({ stop, id }) => {
    heart.draw(viewOf(stop), true);
    expect(container.dataset['heart']).toBe(id);
    expect(heart.story.hidden).toBe(false);
    return container.dataset['pictureInSpace'];
  });
  expect(seen).toEqual(['m87-alma', undefined, 'm87-gmva', 'm87-eht']);
  heart.draw(viewOf(0.0001), false);
  expect(container.dataset['heart']).toBeUndefined();
});

it('fetches a picture only on the way to it', () => {
  const { heart } = setup();
  const given = (across: number) => {
    heart.draw(viewOf(across), true);
    return draw.mock.lastCall?.[1].map(({ id }) => id);
  };
  expect(given(600)).toEqual(['m87']);
  expect(given(116)).toEqual(['m87', 'm87-alma']);
  expect(given(0.0001)).toHaveLength(5);
});

it('marks the black hole’s place only while no picture shows it', () => {
  const { heart, pen, ctx, addColorStop } = setup();
  heart.paint(ctx, viewOf(116));
  expect(pen.fillRect).not.toHaveBeenCalled();
  heart.draw(viewOf(0.2), true);
  heart.paint(ctx, viewOf(0.2, false));
  expect(pen.fillRect).not.toHaveBeenCalled();
  heart.paint(ctx, viewOf(0.2));
  expect(pen.fillRect).toHaveBeenCalledWith(306, 166, 28, 28);
  expect(addColorStop).toHaveBeenCalledWith(0, 'rgb(255 244 224 / 1)');
  pen.fillRect.mockClear();
  heart.draw(viewOf(0.0001), true);
  heart.paint(ctx, viewOf(0.0001));
  expect(pen.fillRect).not.toHaveBeenCalled();
});

it('draws a picked mass’s shadow as wide as it would be, round the black hole alone', () => {
  const { heart, invalidate, arc, ctx } = setup();
  heart.draw(viewOf(0.0001), true);
  heart.paint(ctx, viewOf(0.0001));
  expect(arc).not.toHaveBeenCalled();
  const masses = [...heart.story.querySelectorAll<HTMLButtonElement>('.heart-masses button')];
  masses.find(({ textContent }) => textContent === '6.5')?.click();
  expect(invalidate).toHaveBeenCalledOnce();
  heart.paint(ctx, viewOf(0.0001));
  const [x, y, radius] = arc.mock.lastCall as number[];
  expect([x, y]).toEqual([320, 180]);
  expect((2 * (radius ?? 0)) / (DISTANCE * MICROARCSEC * SCALE)).toBeCloseTo(39.7, 1);
  arc.mockClear();
  heart.draw(viewOf(0.0016), true);
  heart.paint(ctx, viewOf(0.0016));
  expect(arc).not.toHaveBeenCalled();
});

it('glides to a stretch, out to the galaxy, and from its card all the way in', () => {
  const { heart, zoomTo } = setup();
  const press = (root: HTMLElement, text: string) =>
    [...root.querySelectorAll('button')].find((b) => b.textContent.includes(text))?.click();
  press(heart.entrance, 'black hole');
  expect(zoomTo).toHaveBeenLastCalledWith(heartStop(M87_WAY_IN.at(-1) ?? null, DISTANCE));
  heart.draw(viewOf(27), true);
  press(heart.story, 'Start of the jet');
  expect(zoomTo).toHaveBeenLastCalledWith(heartStop(M87_WAY_IN[2] ?? null, DISTANCE));
  press(heart.story, 'Whole galaxy');
  expect(zoomTo).toHaveBeenLastCalledWith(heartStop(null, DISTANCE));
});

it('leaves nothing behind', () => {
  const { heart, container } = setup();
  heart.draw(viewOf(27), true);
  heart.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  expect(container.attributes).toHaveLength(0);
});
