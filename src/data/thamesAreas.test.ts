import { describe, expect, it } from 'vitest';

import file from '../../public/data/thames-areas.json';
import { areaAt, loadThamesAreas } from './thamesAreas';

const load = () => loadThamesAreas('/', () => Promise.resolve(new Response(JSON.stringify(file))));

describe('the areas of London’s plan (#2060)', () => {
  it('has the plan’s 23, from Twickenham to Southend, each with its name inside it', async () => {
    const plan = await load();
    expect(plan.areas).toHaveLength(23);
    expect(plan.areas[0]?.name).toBe('Twickenham');
    for (const area of plan.areas) {
      const [latitude, longitude] = area.middle;
      expect(areaAt(plan, { latitude, longitude })).toBe(area);
    }
  });

  it('says by when each area’s defences are to be raised, as its own page does (#2396)', async () => {
    const { areas } = await load();
    const told = (years: readonly number[]): readonly string[] =>
      areas.filter(({ raiseBy }) => raiseBy.join() === years.join()).map(({ name }) => name);
    // Upstream of the barrier by 2050: the seven from Twickenham to the Isle of Dogs.
    expect(told([2050])).toEqual(areas.slice(0, 7).map(({ name }) => name));
    // The barrier stands between these two: each page gives a date for either side of it.
    expect(told([2040, 2050])).toEqual(['Greenwich', 'Royal Docks']);
    expect(told([2040])).toHaveLength(11);
    // No date where the plan keeps the defences as they are, and the risk grows.
    expect(told([])).toEqual([
      'East Tilbury & Mucking Marshes',
      'Shell Haven & Fobbing Marshes',
      'Hadleigh Marshes',
    ]);
    for (const area of areas) if (area.raiseBy.length === 0) expect(area.tide).toBe('higher');
  });

  it('puts known places in the right one, and high ground in none', async () => {
    const plan = await load();
    // By Westminster Abbey, the O2 and Canvey's middle; then Hampstead Heath.
    expect(areaAt(plan, { latitude: 51.499, longitude: -0.127 })?.name).toBe('London City');
    expect(areaAt(plan, { latitude: 51.502, longitude: 0.004 })?.name).toBe('Greenwich');
    expect(areaAt(plan, { latitude: 51.522, longitude: 0.58 })?.name).toBe('Canvey Island');
    expect(areaAt(plan, { latitude: 51.56, longitude: -0.163 })).toBeNull();
  });
});
