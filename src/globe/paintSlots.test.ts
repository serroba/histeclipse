import { describe, expect, it } from 'vitest';

import { createPaintSlots } from './paintSlots';

describe('places on a painted map', () => {
  it('Given parts added in any order, Then they paint lowest order first', () => {
    const slots = createPaintSlots<string>(() => undefined);
    const dates = slots.add(20);
    const rocks = slots.add(0);
    const ways = slots.add(10);
    dates.show('dates');
    rocks.show('rocks');
    ways.show('ways');
    expect(slots.painters()).toEqual(['rocks', 'ways', 'dates']);
    expect(slots.shown()).toEqual([
      { order: 0, painter: 'rocks' },
      { order: 10, painter: 'ways' },
      { order: 20, painter: 'dates' },
    ]);
  });

  it('Given a part taken away, Then the rest still paint', () => {
    const slots = createPaintSlots<string>(() => undefined);
    const rocks = slots.add(0);
    slots.add(10).show('ways');
    rocks.show('rocks');
    rocks.show(null);
    expect(slots.painters()).toEqual(['ways']);
    expect(slots.shown()).toEqual([{ order: 10, painter: 'ways' }]);
  });

  it('Given the states shown, then taken away, Then the map says whether they paint', () => {
    const slots = createPaintSlots<string>(() => undefined);
    slots.add(0).show('rocks');
    const states = slots.add(100);
    expect(slots.shows(100)).toBe(false);
    states.show('states');
    expect(slots.shows(100)).toBe(true);
    expect(slots.shows(50)).toBe(false);
    states.show(null);
    expect(slots.shows(100)).toBe(false);
  });

  it('Given any part shown or taken away, Then the whole map is painted again', () => {
    let painted = 0;
    const slots = createPaintSlots<string>(() => {
      painted += 1;
    });
    const rocks = slots.add(0);
    expect(painted).toBe(0);
    rocks.show('rocks');
    rocks.show(null);
    expect(painted).toBe(2);
  });

  it('Given a part already away, When it is taken away again, Then nothing is painted', () => {
    let painted = 0;
    const slots = createPaintSlots<string>(() => {
      painted += 1;
    });
    const dates = slots.add(2);
    // As the years play with the dates off, each year takes them away again (#692).
    for (let year = 0; year < 50; year += 1) dates.show(null);
    expect(painted).toBe(0);
    dates.show('dates');
    dates.show(null);
    dates.show(null);
    expect(painted).toBe(2);
  });
  it('Given no part paints another side, Then there is none (#2405)', () => {
    const slots = createPaintSlots<string>(() => undefined);
    slots.add(0).show('rocks');
    expect(slots.others()).toBeNull();
  });

  it('Given a part with another side, Then that side has it, and the rest as on this side', () => {
    let painted = 0;
    const slots = createPaintSlots<string>(() => {
      painted += 1;
    });
    slots.add(0).show('rocks');
    const climate = slots.add(60);
    climate.show('low', 'high');
    expect(slots.painters()).toEqual(['rocks', 'low']);
    expect(slots.others()).toEqual([
      { order: 0, painter: 'rocks' },
      { order: 60, painter: 'high' },
    ]);
    // Nothing on the other side is not the same as the same on both.
    climate.show('low', null);
    expect(slots.others()).toEqual([{ order: 0, painter: 'rocks' }]);
    climate.show(null, 'high');
    expect(slots.painters()).toEqual(['rocks']);
    expect(slots.others()).toEqual([
      { order: 0, painter: 'rocks' },
      { order: 60, painter: 'high' },
    ]);
    climate.show(null);
    expect(slots.others()).toBeNull();
    expect(painted).toBe(5);
  });
  it('Given a change, Then the repaint is told which sides of a curtain it is of (#2405)', () => {
    const told: string[] = [];
    const slots = createPaintSlots<string>(({ near, other }) => {
      told.push(`${near ? 'near' : ''}${other ? ' other' : ''}`.trim());
    });
    const rocks = slots.add(0);
    const climate = slots.add(60);
    // A part that paints the same on both sides changes both.
    rocks.show('rocks');
    climate.show('low', 'high');
    // One side's painter changed, the other's kept.
    climate.show('low', 'higher');
    climate.show('lower', 'higher');
    // The same again asks for a repaint, of both.
    climate.show('lower', 'higher');
    rocks.show('rocks');
    // No curtain any more: the other side now paints what this one does.
    climate.show('lower');
    expect(told).toEqual([
      'near other',
      'near other',
      'other',
      'near',
      'near other',
      'near other',
      'other',
    ]);
  });
});
