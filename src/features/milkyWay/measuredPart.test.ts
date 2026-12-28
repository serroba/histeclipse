import { describe, expect, it } from 'vitest';

import {
  GAIA_REACH,
  markShown,
  MEASURED_REACH,
  measuredReach,
  outlineRadius,
  patchColour,
  wordsPlace,
} from './measuredPart';
import { deepColour, lightBlend } from './starLight';

describe('how far the measured stars reach', () => {
  it('is the farthest star’s distance from the Sun', () => {
    expect(measuredReach([3, 4, 0, 0, 0, 1600, 10, 10, 10])).toBe(1600);
  });

  it('is the catalogue’s 1,623 light-years until the stars arrive', () => {
    expect(measuredReach([])).toBe(MEASURED_REACH);
    expect(MEASURED_REACH).toBe(1623);
  });
});

describe('the patch’s colour', () => {
  it('is the average of the stars’ own colours, each counted once, as light as it can be', () => {
    const [blue, red] = [deepColour(-0.2), deepColour(1.5)];
    const colour = patchColour([...blue, ...red, ...red]);
    expect(colour).not.toBeNull();
    const [r = 0, g = 0, b = 0] = colour ?? [];
    expect(Math.max(r, g, b)).toBe(1);
    // Two red stars to one blue: redder than blue, and neither star's own colour.
    expect(r).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(red[2]);
    expect(g / r).toBeCloseTo((blue[1] + 2 * red[1]) / (blue[0] + 2 * red[0]), 10);
  });

  it('is one star’s hue for one star, and none for no stars', () => {
    expect(patchColour([0.5, 0.25, 0.125])).toEqual([1, 0.5, 0.25]);
    expect(patchColour([])).toBeNull();
    expect(patchColour([0, 0, 0])).toBeNull();
  });
});

describe('how much of the mark shows', () => {
  it('shows none among the stars: at 20, 100, 1,000 and 4,600 light-years', () => {
    for (const ly of [0, 20, 100, 1000, 4600]) expect(markShown(ly)).toBe(0);
  });

  it('takes the stars’ place with no jump, and is whole where the Galaxy is', () => {
    let last = 0;
    for (let ly = 4600; ly <= 12_000; ly += 100) {
      const now = markShown(ly);
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now - last).toBeLessThan(0.03);
      expect(now + lightBlend(ly)).toBeCloseTo(1, 12);
      last = now;
    }
    // The Milky Way stop, between 155,000 and 310,000 light-years out.
    expect(markShown(155_000)).toBe(1);
    expect(markShown(310_000)).toBe(1);
  });

  it('goes again once the Galaxy is left behind', () => {
    expect(markShown(370_000)).toBeLessThan(1);
    expect(markShown(404_000)).toBe(0);
    expect(markShown(1e9)).toBe(0);
  });
});

describe('the mark of stars that reach farther', () => {
  it('comes in once they no longer fill the view, and is whole at the Milky Way stop', () => {
    expect(markShown(28_000, GAIA_REACH)).toBe(0);
    expect(markShown(50_000, GAIA_REACH)).toBeGreaterThan(0);
    expect(markShown(155_000, GAIA_REACH)).toBe(1);
    expect(markShown(404_000, GAIA_REACH)).toBe(0);
  });
});

describe('the outline’s size on screen', () => {
  it('is the stars’ true reach as the camera sees it', () => {
    // A 35° camera on a view 879 px tall: 1,623 light-years from 155,000 away.
    const radius = outlineRadius(1623, 155_000, 35, 879);
    expect(radius).toBeCloseTo((1623 / 155_000) * (439.5 / Math.tan((17.5 * Math.PI) / 180)), 6);
    expect(radius).toBeGreaterThan(10);
    expect(outlineRadius(1623, 77_500, 35, 879)).toBeCloseTo(2 * radius, 6);
  });

  it('is never lost: four pixels at the least, from however far', () => {
    expect(outlineRadius(1623, 1e7, 35, 640)).toBe(4);
  });
});

describe('where the words go', () => {
  const room = { width: 409, height: 879, top: 120, bottom: 150 };
  const size = { width: 120, height: 14 };
  const ring = { x: 200, y: 500, radius: 6 };
  const overlaps = (
    at: { x: number; y: number } | null,
    box: { x: number; y: number; w: number; h: number },
  ) =>
    at !== null &&
    at.x < box.x + box.w &&
    box.x < at.x + size.width &&
    at.y < box.y + box.h &&
    box.y < at.y + size.height;

  it('is under the outline, centred, where nothing is in the way', () => {
    expect(wordsPlace(ring, size, room, [])).toEqual({ x: 140, y: 510 });
  });

  it('keeps clear of the Sun’s name beside the Sun, however wide the font draws it', () => {
    for (const w of [30, 60, 200]) {
      const sun = { x: 208, y: 493, w, h: 14 };
      const at = wordsPlace(ring, size, room, [sun]);
      expect(at).not.toBeNull();
      expect(overlaps(at, sun)).toBe(false);
    }
  });

  it('goes over the outline, or beside it, where a name is under it', () => {
    const under = { x: 100, y: 510, w: 200, h: 40 };
    expect(wordsPlace(ring, size, room, [under])).toEqual({ x: 140, y: 476 });
    const over = { x: 100, y: 470, w: 200, h: 20 };
    expect(wordsPlace(ring, size, room, [under, over])).toEqual({ x: 70, y: 493 });
  });

  it('stays inside the room the panels leave, at the edges and the bottom', () => {
    expect(wordsPlace({ x: 400, y: 725, radius: 6 }, size, room, [])).toEqual({ x: 285, y: 711 });
    expect(wordsPlace({ x: 5, y: 100, radius: 300 }, size, room, [])).toEqual({ x: 4, y: 404 });
  });

  it('goes to a corner of a wide outline, or farther out, where the near places are taken', () => {
    const wide = { x: 200, y: 500, radius: 40 };
    const near = [
      { x: 100, y: 540, w: 90, h: 60 },
      { x: 100, y: 400, w: 200, h: 60 },
      { x: 0, y: 480, w: 400, h: 40 },
    ];
    expect(wordsPlace(wide, size, room, near)).toEqual({ x: 200, y: 544 });
    const under = [...near, { x: 100, y: 540, w: 300, h: 60 }];
    const at = wordsPlace(wide, size, room, under);
    expect(at).not.toBeNull();
    for (const box of under) expect(overlaps(at, box)).toBe(false);
  });

  it('is left out where every place is taken', () => {
    expect(wordsPlace(ring, size, room, [{ x: 0, y: 0, w: 409, h: 879 }])).toBeNull();
  });
});
