// @vitest-environment happy-dom
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import leadJson from '../../../public/data/ice-lead.json';
import { IceLeadSchema } from '../../data/iceLead';
import type { Layer, ViewState } from '../../state/viewState';
import { LEAD_MOMENTS } from './leadMoments';
import { createLeadStrip, leadRange, leadShown, leadText, leadView, timesText } from './leadStrip';

const record = v.parse(IceLeadSchema, leadJson);
const { cores } = record;

describe('lead in Greenland’s ice under the years’ slider (#2079)', () => {
  it('Given a year, Then the caption says its lead, whose ice says it, and what was happening', () => {
    expect(leadText(cores, 110)).toBe(
      'Lead in Greenland’s ice, 101–125 CE: 2.5 times natural (Renland core) · Rome at its height',
    );
    expect(leadText(cores, 1360)).toContain('(Renland core) · the Black Death');
    expect(leadText(cores, 1960)).toContain('32 times natural (Hans Tausen core)');
    // Past the last ice, that ice's; before the record, where it starts.
    expect(leadText(cores, 2026)).toBe(leadText(cores, 1995));
    expect(leadText(cores, -2000)).toContain('starts in 1100 BCE');
    expect(timesText(9.96)).toBe('10 times natural');
  });

  it('Given lead no higher than natural ice strays, Then the caption says so, and no event it lacks', () => {
    expect(leadText(cores, -950)).toBe(
      'Lead in Greenland’s ice, 975–951 BCE: 0.8 times natural, no more than ice varies by itself (Renland core)',
    );
    expect(leadText(cores, 110)).not.toContain('varies by itself');
  });

  it('Given the named rises and falls, Then they are in order and never overlap', () => {
    LEAD_MOMENTS.slice(1).forEach(({ first, last }, index) => {
      expect(first).toBeGreaterThan(LEAD_MOMENTS[index]?.last ?? Infinity);
      expect(last).toBeGreaterThan(first);
    });
  });

  it('Given the years shown, Then only the cores in them are drawn, the natural level in the scale', () => {
    expect(leadView(cores, 1900, 2010, 1950).lines.map(({ id }) => id)).toEqual(['hans-tausen']);
    expect(leadView(cores, -9000, -5000, -6000).lines).toEqual([]);
    expect(leadView(cores, 2050, 2100, 2060).lines).toEqual([]);
    expect(leadView(cores, 1750, 2010, 2010).from).toBe('hans-tausen');
    expect(leadView(cores, -9000, 2010, -6000).from).toBeNull();
    const { low, high } = leadRange(leadView(cores, 1900, 2010, 1950));
    expect(low).toBeLessThan(0);
    expect(high).toBeGreaterThan(Math.log10(38));
  });

  it('Given a view, Then the strip draws both cores, their natural bands and the names with room', () => {
    const strip = createLeadStrip(vi.fn(), document.createElement('button'));
    const view = leadView(cores, -1099, 2010, 110);
    strip.render(view);
    expect(strip.root.hidden).toBe(false);
    expect(strip.root.querySelectorAll('.lead-line')).toHaveLength(2);
    expect(strip.root.querySelectorAll('.lead-natural')).toHaveLength(2);
    expect(strip.root.querySelectorAll('.lead-level')).toHaveLength(2);
    const names = [...strip.root.querySelectorAll('.lead-name')].map((name) => name.textContent);
    expect(names).toContain('Rome');
    expect(strip.root.getAttribute('aria-label')).toContain('2.5 times natural');
    // The caption's swatch is the colour of the core it speaks from.
    expect(strip.root.querySelector('.lead-swatch')?.classList).toContain('is-renland');
    const line = strip.root.querySelector('.lead-line');
    strip.render({ ...view, year: 3000 });
    expect(strip.root.querySelector<HTMLElement>('.lead-cursor')?.hidden).toBe(true);
    expect(strip.root.querySelector('.lead-line')).toBe(line);
  });

  it('Given years with no tenfold lead, Then that line is not drawn; with no ice, nor is the strip', () => {
    const strip = createLeadStrip(vi.fn());
    strip.render(leadView(cores, -1099, 1000, 110));
    expect(strip.root.querySelectorAll('.lead-level')).toHaveLength(1);
    expect(strip.root.querySelectorAll<HTMLElement>('.lead-tick')[1]?.hidden).toBe(true);
    strip.render(leadView(cores, 2050, 2100, 2060));
    expect(strip.root.hidden).toBe(true);
    strip.render(null);
    expect(strip.root.hidden).toBe(true);
  });

  it('Given a single year, Then it is still drawn, at the strip’s start, and names have no room', () => {
    const strip = createLeadStrip(vi.fn());
    strip.render(leadView(cores, 110, 110, 110));
    expect(strip.root.hidden).toBe(false);
    expect(strip.root.innerHTML).not.toContain('NaN');
    expect(strip.root.querySelector<HTMLElement>('.lead-cursor')?.style.left).toBe('0%');
    expect(strip.root.querySelectorAll('.lead-name')).toHaveLength(0);
  });

  it('Given a core with no steps, Then its natural band spans the years shown, and it says nothing', () => {
    const view = leadView(cores, -1099, 2010, 110);
    const empty = cores.slice(0, 1).map((core) => ({ ...core, points: [] }));
    const strip = createLeadStrip(vi.fn());
    strip.render({ ...view, lines: empty });
    const band = strip.root.querySelector('.lead-natural')?.getAttribute('points') ?? '';
    expect(band).toMatch(/^0\.0,\S+ 1000\.0,/);
    expect(leadText(empty, 110)).toBe(leadText([], 110));
  });

  it('Given the strip dragged, Then it says the year under the pointer', () => {
    const onYear = vi.fn();
    const strip = createLeadStrip(onYear);
    const plot = strip.root.querySelector<HTMLElement>('.lead-plot');
    if (plot === null) throw new Error('no plot');
    plot.setPointerCapture = vi.fn();
    plot.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20);
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 50 }));
    expect(onYear).not.toHaveBeenCalled();
    strip.render(leadView(cores, -1000, 2000, 110));
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 50 }));
    expect(onYear.mock.calls).toEqual([[500]]);
  });

  it('Given Ancient mining on over the years, Then its record is asked for, and only then', () => {
    const state = {
      layers: new Set<Layer>(['ancientMining']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 110 } },
    } as unknown as ViewState;
    const lead = { want: vi.fn(), value: () => record };
    const shown = { first: -1099, last: 2010 };
    expect(leadShown({ ...state, layers: new Set() }, lead, shown)).toBeNull();
    expect(leadShown({ ...state, ma: 20 }, lead, shown)).toBeNull();
    expect(leadShown({ ...state, mode: 'sky' }, lead, shown)).toBeNull();
    expect(lead.want).not.toHaveBeenCalled();
    expect(leadShown(state, lead, shown)?.lines).toHaveLength(2);
    expect(leadShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
