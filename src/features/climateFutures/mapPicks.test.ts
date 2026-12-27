import { describe, expect, it } from 'vitest';

import { isMapPick, MAP_NAMES, MAP_PICKS, mapPicked, picking } from './mapPicks';

describe('the maps the bar offers for Climate futures (#2403)', () => {
  it('names four, in the row’s order', () => {
    expect(MAP_PICKS.map((pick) => MAP_NAMES[pick])).toEqual([
      'Warming',
      'Rain',
      'Coasts',
      'Work hours',
    ]);
    expect(isMapPick('coasts')).toBe(true);
    expect(isMapPick('atlantic')).toBe(false);
  });

  it('says which is picked from the page and the field', () => {
    expect(mapPicked({ page: 'timeline', variable: 'temperature' }, false)).toBe('warming');
    expect(mapPicked({ page: 'map', variable: 'precipitation' }, false)).toBe('rain');
    expect(mapPicked({ page: 'when', variable: 'temperature' }, false)).toBe('warming');
    expect(mapPicked({ page: 'coasts', variable: 'precipitation' }, false)).toBe('coasts');
  });

  it('picks none on a page that draws no map', () => {
    expect(mapPicked({ page: 'amoc', variable: 'temperature' }, false)).toBeNull();
    expect(mapPicked({ page: 'amoc', variable: 'temperature' }, true)).toBeNull();
  });

  it('picks the hours only on the page that tells them', () => {
    expect(mapPicked({ page: 'timeline', variable: 'temperature' }, true)).toBe('hours');
    expect(mapPicked({ page: 'map', variable: 'temperature' }, true)).toBe('warming');
    expect(mapPicked({ page: 'coasts', variable: 'temperature' }, true)).toBe('coasts');
  });

  it('keeps a field on the page it is on, where that page draws fields', () => {
    expect(picking('rain', 'map')).toEqual({ variable: 'precipitation', page: 'map' });
    expect(picking('warming', 'when')).toEqual({ variable: 'temperature', page: 'when' });
  });

  it('comes back to the year’s page for a field from a page with another map, or none', () => {
    expect(picking('warming', 'coasts')).toEqual({ variable: 'temperature', page: 'timeline' });
    expect(picking('rain', 'amoc')).toEqual({ variable: 'precipitation', page: 'timeline' });
  });

  it('goes to the coasts’ page, and to the year’s for the hours', () => {
    expect(picking('coasts', 'timeline')).toEqual({ page: 'coasts' });
    expect(picking('hours', 'map')).toEqual({ page: 'timeline' });
  });
});
