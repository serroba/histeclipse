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

  it('puts known places in the right one, and high ground in none', async () => {
    const plan = await load();
    // By Westminster Abbey, the O2 and Canvey's middle; then Hampstead Heath.
    expect(areaAt(plan, { latitude: 51.499, longitude: -0.127 })?.name).toBe('London City');
    expect(areaAt(plan, { latitude: 51.502, longitude: 0.004 })?.name).toBe('Greenwich');
    expect(areaAt(plan, { latitude: 51.522, longitude: 0.58 })?.name).toBe('Canvey Island');
    expect(areaAt(plan, { latitude: 51.56, longitude: -0.163 })).toBeNull();
  });
});
