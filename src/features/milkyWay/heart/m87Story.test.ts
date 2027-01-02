import { describe, expect, it } from 'vitest';
import { citedIds } from '../../../sources/cite';
import { SOURCES } from '../../../sources/registry';
import { heartStop } from './heartStop';
import { M87_PICTURES, shownAt } from './m87Pictures';
import { M87_PAGES, M87_WAY_IN, stretchAt, widthInWords } from './m87Story';

describe('the story of the way in to M87’s black hole', () => {
  it('goes stretch by stretch inward, each with its stop inside it', () => {
    expect(stretchAt(116)).toBeUndefined();
    for (const [index, stretch] of M87_WAY_IN.entries()) {
      expect(stretchAt(stretch.stop)).toBe(stretch);
      const next = M87_WAY_IN[index + 1];
      if (next) expect(next.from).toBeLessThan(stretch.stop);
    }
  });

  it('credits the pictures of every stretch that shows one, and cites what it says', () => {
    for (const { id, stop, credit, seen, text } of M87_WAY_IN) {
      const shows = Math.max(...M87_PICTURES.map((picture) => shownAt(picture, stop)));
      expect(shows > 0.9).toBe(credit !== undefined);
      expect(seen === undefined).toBe(credit === undefined);
      expect(M87_PAGES[id].length > 0).toBe(credit !== undefined);
      for (const source of citedIds(text)) expect(SOURCES).toHaveProperty(source);
      if (credit !== undefined) expect(citedIds(text)).not.toEqual([]);
    }
  });

  it('says how wide a view is against something known', () => {
    expect(widthInWords(6600)).toEqual([
      '6,600 light-years wide',
      '1,600 × the way to the nearest star',
    ]);
    expect(widthInWords(0.029)).toEqual(['0.029 light-years wide', '31 × Neptune’s orbit']);
    expect(widthInWords(1)[0]).toBe('1 light-year wide');
    expect(widthInWords(170_000)).toEqual([
      '170,000 light-years wide',
      '1.7 × the width of the Milky Way',
    ]);
  });

  it('stops farther out for the whole galaxy than for any stretch', () => {
    const stops = [null, ...M87_WAY_IN].map((stretch) => heartStop(stretch, 54.8));
    expect(stops).toEqual(stops.toSorted((a, b) => b - a));
    // Some 42,000 light-years, as the galaxy's own close-up; a few thousand AU at the ring.
    expect(stops[0]).toBeGreaterThan(5e13);
    expect(stops.at(-1)).toBeLessThan(7e7);
  });
});
