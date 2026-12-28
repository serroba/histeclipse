import { describe, expect, it } from 'vitest';
import { blackHoleAt, blackHoleCard, STELLAR_BLACK_HOLES } from './galaxyBlackHoles';

const SUN = [0, 8.15, 0.0208] as const;

function hole(key: string) {
  const found = STELLAR_BLACK_HOLES.find((each) => each.key === key);
  if (found === undefined) throw new Error(key);
  return found;
}

describe('the black holes stars left', () => {
  it('stands each its own distance from the Sun', () => {
    for (const each of STELLAR_BLACK_HOLES) {
      const at = blackHoleAt(each, SUN);
      const away = Math.hypot(at[0] - SUN[0], at[1] - SUN[1], at[2] - SUN[2]);
      expect(away).toBeCloseTo(each.kpc, 6);
    }
  });

  it('puts Cygnus X-1 the way its Galactic longitude, about 71°, points', () => {
    const at = blackHoleAt(hole('cygnus-x1'), SUN);
    const longitude = (Math.atan2(at[0] - SUN[0], SUN[1] - at[1]) * 180) / Math.PI;
    expect(longitude).toBeCloseTo(71.3, 0);
  });

  it('opens a card with its sources and the ways in to it and to Sagittarius A*', () => {
    let inside = 0;
    const close: string[] = [];
    const card = blackHoleCard(hole('gaia-bh3'), {
      goInside: () => {
        inside += 1;
      },
      solarSystem: () => undefined,
      blackHoles: () => undefined,
      closeUp: (key) => close.push(key),
      visitHole: (key) => close.push(key),
    });
    expect(card.title).toBe('Gaia BH3');
    expect(card.links.every(({ href }) => href.startsWith('https://doi.org/'))).toBe(true);
    card.related?.[0]?.run();
    expect(close).toEqual(['gaia-bh3']);
    card.related?.[2]?.run();
    expect(inside).toBe(1);
  });
});
