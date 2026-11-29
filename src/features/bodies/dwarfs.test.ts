import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadDwarfPlanets, type DwarfOrbits } from '../../astro/dwarfPlanets';
import type { LoadOnce } from '../../state/loadOnce';
import type { JulianDay } from '../../time/julianDay';
import { barWhy, createDwarfs } from './dwarfs';

const text = readFileSync('public/data/dwarf-planets.json', 'utf8');
const orbits = await loadDwarfPlanets('x', () => Promise.resolve(new Response(text)));
const JD = 2457217.99 as JulianDay;

/** The parts the dwarf planets use, recording what they are told. */
function world(maxTextureSize: number, loaded: DwarfOrbits | null) {
  const maps: string[] = [];
  const bars: unknown[] = [];
  let wanted = 0;
  const dwarfs = createDwarfs({
    base: '/',
    fetchJson: () => Promise.resolve(new Response(text)),
    globe: {
      maxTextureSize,
      setBodyOrbits: () => undefined,
      wearMap: (_, url) => maps.push(url ?? 'painted'),
    },
    once: <T>() =>
      ({
        value: () => loaded as T | null,
        want: () => {
          wanted += 1;
        },
      }) as unknown as LoadOnce<T>,
    bodyBar: { render: (view) => bars.push(view) },
  });
  return { dwarfs, maps, bars, wanted: () => wanted };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the dwarf planets as a part of the bodies (#1329)', () => {
  it('Given Pluto in view from afar, Then it wears its first map and the bar tells of it', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { dwarfs, maps, bars } = world(16_384, orbits);
    dwarfs.show('pluto', false, JD);
    expect(maps).toEqual(['/textures/dwarfs/pluto-2048.jpg']);
    const bar = bars[0] as { name: string; text: string };
    expect(bar.name).toBe('Pluto');
    expect(bar.text).toMatch(/^A dwarf planet/);
  });

  it('Given it close up on a screen that holds it, Then its sharpest map: 8192 wide', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { dwarfs, maps } = world(16_384, orbits);
    dwarfs.show('pluto', true, JD);
    expect(maps).toEqual(['/textures/dwarfs/pluto-8192.jpg']);
  });

  it('Given it close up on a phone, or graphics that hold less, Then the 4096', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const phone = world(16_384, orbits);
    phone.dwarfs.show('pluto', true, JD);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const small = world(4096, orbits);
    small.dwarfs.show('pluto', true, JD);
    expect([...phone.maps, ...small.maps]).toEqual([
      '/textures/dwarfs/pluto-4096.jpg',
      '/textures/dwarfs/pluto-4096.jpg',
    ]);
  });

  it('Given its orbit not yet in, Then it is nowhere yet, the bar is empty, and it is asked for', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { dwarfs, bars, wanted } = world(8192, null);
    expect(dwarfs.fromEarth('pluto', JD)).toBeNull();
    dwarfs.show('pluto', false, JD);
    expect(bars).toEqual([null]);
    dwarfs.want();
    expect(wanted()).toBe(1);
  });

  it('Given its orbit, Then it is some 32 AU from Earth in July 2015', () => {
    const { dwarfs } = world(8192, orbits);
    const at = dwarfs.fromEarth('pluto', JD);
    expect(Math.hypot(...(at ?? [0, 0, 0])) / 149_597_870.7).toBeCloseTo(31.9, 0);
  });

  it('Given the body in view, Then the bar’s book opens the dwarf planets’, the moons’ or the bodies’', () => {
    expect(barWhy('pluto')).toBe('dwarfPlanets');
    expect(barWhy('charon')).toBe('moons');
    expect(barWhy('mars')).toBe('bodies');
  });
});
