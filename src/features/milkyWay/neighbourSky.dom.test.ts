// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';

import { equatorial, type Projection } from '../../globe/galaxyProjection';
import { NEIGHBOURS } from './neighbours';
import { neighbourSky } from './neighbourSky';

function fixture() {
  const root = document.createElement('div');
  const select = vi.fn<(key: string | null) => void>();
  const back = vi.fn<() => void>();
  const sky = neighbourSky(root, select, back);
  const buttons = Array.from(root.querySelectorAll('button'));
  for (const button of buttons) Object.defineProperty(button, 'offsetWidth', { value: 80 });
  const name = (id: string) => {
    const title = id === 'home' ? 'Milky Way' : NEIGHBOURS.find((item) => item.id === id)?.name;
    const button = buttons.find((b) => b.textContent === title);
    if (!button) throw new Error('Missing button for ' + id);
    return button;
  };
  // How bright each glyph is drawn, in order.
  const alphas: number[] = [];
  const pen = {
    globalAlpha: 1,
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(() => {
      alphas.push(pen.globalAlpha);
    }),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
  };
  function draw(
    project: Projection['project'],
    key: string | null = null,
    distance = 1e16,
    pictured?: number,
    taken?: Projection['taken'],
  ) {
    const view = {
      width: 800,
      height: 600,
      project,
      matrix: new Matrix4(),
      eye: new Vector3(),
      stretch: 1,
      closer: 1,
      horizonMly: 46_186,
      ...(taken && { taken }),
    };
    sky.draw(pen as unknown as CanvasRenderingContext2D, view, distance, key, pictured);
  }
  return { draw, hit: sky.hit, name, select, back, pen, alphas };
}

/** Force known centres onto specific pixels and clip the other points, including axis tips. */
function pixels(points: Record<string, [number, number]>): Projection['project'] {
  const targets = NEIGHBOURS.map(({ id, ra, dec, distanceMly }) => ({
    id,
    centre: equatorial(ra, dec, distanceMly),
  }));
  return (point) => {
    const id =
      point.length() < 0.03 ? 'home' : targets.find(({ centre }) => centre.equals(point))?.id;
    const pair = id === undefined ? undefined : points[id];
    return pair ? { x: pair[0], y: pair[1], scale: 1 } : null;
  };
}

it('takes its names and dots away, and answers no tap, when nothing of it is in view', () => {
  const { draw, hit, name, select, alphas } = fixture();
  draw(pixels({ home: [400, 300], m31: [200, 100] }));
  expect(name('m31').style.visibility).not.toBe('hidden');
  alphas.length = 0;
  draw(() => null);
  expect(name('home').style.visibility).toBe('hidden');
  expect(name('m31').style.visibility).toBe('hidden');
  expect(alphas).toEqual([]);
  expect(hit(200, 100)).toBe(false);
  expect(select).not.toHaveBeenCalled();
});

it('projects the major axis east of north and scales the marked extent of Andromeda', () => {
  const { draw, hit, name, pen, select } = fixture();
  const m31 = NEIGHBOURS.find((item) => item.id === 'm31');
  if (!m31) throw new Error('Missing Andromeda');
  // A face-on view of Earth's sky with north up, east right and 400 pixels per Mly.
  const centre = equatorial(m31.ra, m31.dec, m31.distanceMly);
  const east = new Vector3(0, 0, 1).cross(centre).normalize();
  const north = centre.clone().cross(east).normalize();
  draw((point) => {
    const delta = point.clone().sub(centre);
    if (delta.length() > 0.01) return null;
    return { x: 400 + 400 * delta.dot(east), y: 300 - 400 * delta.dot(north), scale: 400 };
  }, 'galaxy-m31');
  expect(name('m31').dataset['facts']).toContain('Spiral · 2.53 Mly');
  expect(pen.translate).toHaveBeenCalledWith(400, 300);
  expect(pen.rotate).toHaveBeenCalledWith(expect.closeTo((-55 * Math.PI) / 180, 6));
  expect(pen.scale).toHaveBeenCalledWith(1, expect.closeTo(0.324, 3));
  expect(pen.stroke).toHaveBeenCalledOnce();
  expect(name('m31').classList.contains('selected')).toBe(true);
  // Optical diameter is about 140 kly, i.e. 56 pixels here.
  expect(hit(427, 300)).toBe(true);
  expect(hit(429, 300)).toBe(false);
  expect(select).toHaveBeenCalledExactlyOnceWith('galaxy-m31');
});

it('keeps crowded glyphs selectable when only two labels fit', () => {
  const { draw, hit, name, pen, select } = fixture();
  draw(pixels({ m31: [200, 200], m32: [220, 200], m110: [240, 200] }));
  expect(pen.fillRect).toHaveBeenCalledTimes(3);
  expect(name('m31').style.visibility).toBe('visible');
  expect(name('m32').style.visibility).toBe('visible');
  // The 80 px names overlap horizontally. One must be above and the other below.
  const top = (id: string) => Number.parseInt(name(id).style.transform.split(',')[1] ?? '', 10);
  expect(top('m31')).toBeGreaterThan(200);
  expect(top('m32')).toBeLessThan(200 - 26);
  expect(name('m110').style.visibility).toBe('hidden');
  expect(hit(250, 200)).toBe(true);
  expect(select).toHaveBeenCalledWith('galaxy-m110');
  name('m32').click();
  expect(select).toHaveBeenLastCalledWith('galaxy-m32');
  draw(pixels({ m110: [550, 200] }));
  expect(name('m110').style.visibility).toBe('visible');
  expect(hit(250, 200)).toBe(false);
});

it('declutters at survey scale or close to home, retaining the selection and the way back', () => {
  const { draw, hit, name, back, pen } = fixture();
  const project = pixels({ home: [200, 150], lmc: [204, 151], m87: [410, 150] });
  draw(project, null, 1e17);
  expect(name('home').style.visibility).toBe('visible');
  name('home').click();
  expect(back).toHaveBeenCalledOnce();
  expect(hit(204, 151)).toBe(false);
  expect(hit(410, 150)).toBe(true);
  // A missing position angle is drawn round, even when the projected tip is clipped.
  expect(pen.scale).toHaveBeenLastCalledWith(1, 1);
  expect(pen.rotate).toHaveBeenLastCalledWith(0);
  draw(project, 'galaxy-lmc', 3e18);
  expect(hit(204, 151)).toBe(true);
  // A still-resolved landmark survives at survey scale.
  expect(hit(410, 150)).toBe(true);
  expect(name('m87').style.visibility).toBe('visible');
  draw(pixels({ lmc: [210, 400] }));
  expect(name('home').style.visibility).toBe('hidden');
  expect(name('lmc').classList.contains('selected')).toBe(false);
});

it('moves a name over its galaxy, or aside, only while it would touch the distance (#2451)', () => {
  const { draw, name } = fixture();
  const home = pixels({ home: [200, 150] });
  const place = (taken: Projection['taken']) => {
    draw(home, null, 1e17, undefined, taken);
    const { visibility, transform } = name('home').style;
    return visibility === 'visible' ? transform : visibility;
  };
  const under = 'translate(160px,162px)';
  expect(place([])).toBe(under);
  expect(place([{ x: 180, y: 160, w: 136, h: 19 }])).toBe('translate(160px,112px)');
  expect(place([{ x: 180, y: 200, w: 136, h: 19 }])).toBe(under);
  // Two lines across the galaxy itself leave no room over or under it: it slides aside.
  expect(place([{ x: 180, y: 133, w: 136, h: 34 }])).toBe('translate(95px,162px)');
  // Not so far that it would seem another's.
  expect(place([{ x: 120, y: 133, w: 136, h: 34 }])).toBe('hidden');
});

it('rejects centres beyond each edge and keeps the names of visible corner objects on screen', () => {
  const { draw, name, pen, hit } = fixture();
  draw(
    pixels({
      m31: [-1, 100],
      m32: [801, 100],
      m33: [400, -1],
      m110: [400, 601],
      lmc: [2, 2],
      smc: [798, 598],
    }),
    'galaxy-m31',
  );
  expect(pen.fillRect).toHaveBeenCalledTimes(2);
  expect(hit(0, 100)).toBe(false);
  expect(name('lmc').style.transform).toMatch(/^translate\(4px,\s*\d+px\)$/);
  expect(name('smc').style.transform).toMatch(/^translate\(716px,\s*5\d\dpx\)$/);
});

it('reveals galaxies with increasing distance and chooses the closer projected centre', () => {
  const { draw, hit, select, name } = fixture();
  const sky = pixels({ m31: [220, 130], m32: [230, 130], ngc4993: [255, 390] });
  draw(sky);
  expect(name('ngc4993').style.visibility).toBe('hidden');
  expect(hit(229, 130)).toBe(true);
  expect(select).toHaveBeenLastCalledWith('galaxy-m32');
  draw(sky, null, 3e17);
  expect(name('ngc4993').style.visibility).toBe('visible');
});

it('lets the selected glyph give way as its picture in space takes over (#2037)', () => {
  const { draw, alphas, pen, hit, select } = fixture();
  const points = pixels({ m31: [200, 200], m33: [500, 300] });
  draw(points, 'galaxy-m31', 1e16, 0.75);
  // Home is off screen: the selected galaxy is drawn first, then the rest whole.
  expect(alphas).toEqual([0.25, 1]);
  expect(pen.save).toHaveBeenCalled();
  alphas.length = 0;
  draw(points, 'galaxy-m31');
  expect(alphas).toEqual([1, 1]);
  // Faded, it is still picked by a tap.
  draw(points, 'galaxy-m31', 1e16, 1);
  expect(hit(200, 200)).toBe(true);
  expect(select).toHaveBeenLastCalledWith('galaxy-m31');
});

it('fades another galaxy’s glyph grown into a haze over the selected one’s picture (#2037)', () => {
  const { draw, alphas } = fixture();
  // Andromeda beside M32, close up: its glyph as tall as the view.
  const near: Projection['project'] = (point) => {
    const m31 = NEIGHBOURS.find(({ id }) => id === 'm31');
    if (!m31) return null;
    const hit = equatorial(m31.ra, m31.dec, m31.distanceMly).equals(point);
    return hit ? { x: 300, y: 200, scale: 1e6 } : null;
  };
  draw(near, 'galaxy-m32', 1e16, 1);
  expect(alphas).toEqual([0]);
  alphas.length = 0;
  draw(near, 'galaxy-m32', 1e16, 0.5);
  expect(alphas).toEqual([0.5]);
  // With no picture shown, it is drawn whole, as before.
  alphas.length = 0;
  draw(near, 'galaxy-m32', 1e16, 0);
  expect(alphas).toEqual([1]);
});
