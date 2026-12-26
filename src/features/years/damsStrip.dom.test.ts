// @vitest-environment happy-dom
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/dams-world.json' with { type: 'json' };
import { DamsWorldSchema } from '../../data/damsWorld';
import type { Layer, ViewState } from '../../state/viewState';
import { createAreaStrip } from './areaStrip';
import { damsShown, damsText, damsView } from './damsStrip';

const world = v.parse(DamsWorldSchema, worldJson);

describe('the room behind dams under the years’ slider (#2081)', () => {
  it('Given a year, Then the caption says its room, and its share of the last year’s', () => {
    expect(damsText(world, 1960)).toBe(
      'Room for water behind dams, 1960: 1,821 km³, 26% of 2023’s',
    );
    expect(damsText(world, 2023)).toBe('Room for water behind dams, 2023: 6,992 km³');
    // Past the list, its last year's; before the record, where it starts.
    expect(damsText(world, 2026)).toBe(damsText(world, 2023));
    expect(damsText(world, 1700)).toBe('Room for water behind dams: added up here from 1750.');
  });

  it('Given the years shown, Then only theirs are drawn, on the scale of them all', () => {
    const view = damsView(world, 1900, 1950, 1920);
    expect([view.points[0]?.[0], view.points.at(-1)?.[0], view.points.length]).toEqual([
      1900, 1950, 51,
    ]);
    expect(view.most).toBe(7011);
  });

  it('Given a view, Then the strip fills the room up to its line, and marks the year', () => {
    const strip = createAreaStrip('dams', vi.fn(), document.createElement('button'));
    strip.render(damsView(world, 1750, 2026, 1888));
    expect(strip.root.hidden).toBe(false);
    expect(strip.root.getAttribute('aria-label')).toContain('Room for water behind dams, 1888');
    expect(strip.root.querySelectorAll('.area-fill, .area-line')).toHaveLength(2);
    expect(strip.root.innerHTML).not.toContain('NaN');
    const cursor = strip.root.querySelector<HTMLElement>('.area-cursor');
    expect(cursor?.style.left).toBe('50%');
    // The same years again: only the mark moves.
    const line = strip.root.querySelector('.area-line');
    strip.render(damsView(world, 1750, 2026, 3000));
    expect(cursor?.hidden).toBe(true);
    expect(strip.root.querySelector('.area-line')).toBe(line);
    strip.render(damsView(world, 1800, 2026, 1900));
    expect(strip.root.querySelector('.area-line')).not.toBe(line);
  });

  it('Given a second figure beside the first, Then it is a line, and both are marked and said', () => {
    const strip = createAreaStrip('fishing', vi.fn());
    const view = damsView(world, 1900, 2000, 1950);
    const marks = () =>
      strip.root.querySelectorAll('.area-said:not([hidden]) .area-mark:not([hidden])');
    strip.render(view);
    expect([marks().length, strip.root.querySelector('.area-beside')]).toEqual([0, null]);
    const beside = {
      points: [
        [1900, 0],
        [2000, view.most],
      ] as const,
      text: 'farmed: 3',
    };
    strip.render({ ...view, of: 'both', text: 'wild: 2', beside });
    expect(marks()).toHaveLength(2);
    expect(strip.root.querySelector('.area-beside')?.getAttribute('points')).toBe(
      '0.0,100.0 1000.0,4.0',
    );
    expect(strip.root.getAttribute('aria-label')).toBe('The years shown. wild: 2; farmed: 3');
    strip.render(view);
    expect(marks()).toHaveLength(0);
  });

  it('Given years without dams added up, or none, Then the strip is not shown', () => {
    const strip = createAreaStrip('dams', vi.fn());
    strip.render(damsView(world, -9000, 1000, 500));
    expect(strip.root.hidden).toBe(true);
    strip.render(null);
    expect(strip.root.hidden).toBe(true);
  });

  it('Given one year alone in view, Then its mark is at the start, not off the scale', () => {
    const strip = createAreaStrip('dams', vi.fn());
    const view = damsView(world, 1900, 1901, 1900);
    strip.render({ ...view, last: 1900 });
    expect(strip.root.querySelector<HTMLElement>('.area-cursor')?.style.left).toBe('0%');
    expect(strip.root.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it('Given the strip dragged, Then it says the year under the pointer', () => {
    const onYear = vi.fn();
    const strip = createAreaStrip('dams', onYear);
    const plot = strip.root.querySelector<HTMLElement>('.area-plot');
    if (plot === null) throw new Error('no plot');
    plot.setPointerCapture = vi.fn();
    plot.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20);
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 50 }));
    expect(onYear).not.toHaveBeenCalled();
    strip.render(damsView(world, 1800, 2000, 1900));
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 50 }));
    expect(onYear.mock.calls).toEqual([[1900]]);
  });

  it('Given Dams on over the years, Then the record is asked for, and only then', () => {
    const state = {
      layers: new Set<Layer>(['dams']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 1960 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => world };
    const shown = { first: 1750, last: 2026 };
    expect(damsShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(damsShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(damsShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    expect(damsShown(state, record, shown)?.points).toHaveLength(274);
    expect(damsShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
