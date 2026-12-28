import { describe, expect, it } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import type { ThamesAreas } from '../../data/thamesAreas';
import { aimOf, APART, areaAsked } from './planArea';

const plan = file as unknown as ThamesAreas;
const LONDON = { latitude: 51.5, longitude: 0.1 };
const CANVEY = { latitude: 51.524, longitude: 0.567 };
const OFFSHORE = { latitude: 51.48, longitude: 0.9 };

describe('the area a tap asks about while London’s plan is followed (#2398)', () => {
  it('is none for the pin the plan was entered with: that is a place, not a question', () => {
    const asking = areaAsked();
    // Not followed: nothing is asked, wherever the pin is.
    expect(asking.seen({ planStep: null, location: CANVEY }, plan)).toBeNull();
    // Entered with the pin in Thamesmead, and on through the steps.
    expect(asking.seen({ planStep: 1, location: LONDON }, plan)).toBeNull();
    expect(asking.seen({ planStep: 2, location: { ...LONDON } }, plan)).toBeNull();
  });

  it('is the area the pin is moved into, and none off the areas', () => {
    const asking = areaAsked();
    asking.seen({ planStep: 1, location: LONDON }, plan);
    const canvey = asking.seen({ planStep: 1, location: CANVEY }, plan);
    expect(canvey?.area.name).toBe('Canvey Island');
    // With the pin the tap put there: the map names the area at it.
    expect(canvey?.pin).toBe(CANVEY);
    // The same pin on the next step: the very same answer, not looked up again.
    expect(asking.seen({ planStep: 2, location: { ...CANVEY } }, plan)).toBe(canvey);
    expect(asking.seen({ planStep: 2, location: OFFSHORE }, plan)).toBeNull();
    expect(asking.seen({ planStep: 2, location: null }, plan)).toBeNull();
    // Back on the pin the plan was entered with: nothing is asked.
    expect(asking.seen({ planStep: 2, location: LONDON }, plan)).toBeNull();
  });

  it('waits for the areas, and starts afresh each time the plan is entered', () => {
    const asking = areaAsked();
    // Entered with no pin, and the areas not yet loaded.
    expect(asking.seen({ planStep: 0, location: null }, null)).toBeNull();
    expect(asking.seen({ planStep: 0, location: CANVEY }, null)).toBeNull();
    expect(asking.seen({ planStep: 0, location: CANVEY }, plan)?.area.name).toBe('Canvey Island');
    // Left, and entered again with the pin where it was put: it is the place now.
    expect(asking.seen({ planStep: null, location: CANVEY }, plan)).toBeNull();
    expect(asking.seen({ planStep: 0, location: CANVEY }, plan)).toBeNull();
    expect(asking.seen({ planStep: 0, location: LONDON }, plan)?.area.name).toBe('Thamesmead');
  });
});

describe('what the plan aims for in an area, in a line', () => {
  it('is the aim’s own words where the tide and the river agree', () => {
    expect(aimOf({ tide: 'same', river: 'same' })).toBe('The same risk as today');
    expect(aimOf({ tide: 'lower', river: 'lower' })).toBe('Less risk than today');
    expect(aimOf({ tide: 'higher', river: 'higher' })).toBe('More risk than today');
  });

  it('tells the tide from the river where they differ, as in Twickenham and Richmond', () => {
    expect(aimOf({ tide: 'lower', river: 'higher' })).toBe('Less tide risk, more river risk');
    expect(plan.areas.filter(({ tide, river }) => tide !== river).map(({ name }) => name)).toEqual([
      'Twickenham',
      'Richmond',
    ]);
  });
});

describe('the parts of an area the plan sets apart from its aim', () => {
  it('are in two of the areas where the plan accepts more risk, by their names in the file', () => {
    const red = plan.areas.filter(({ tide }) => tide === 'higher').map(({ name }) => name);
    expect(Object.keys(APART)).toEqual(['North Kent Marshes', 'Shell Haven & Fobbing Marshes']);
    for (const name of Object.keys(APART)) expect(red).toContain(name);
  });
});
