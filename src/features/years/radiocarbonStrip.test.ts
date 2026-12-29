// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/radiocarbon.json';
import type { Radiocarbon } from '../../data/radiocarbon';
import { RADIOCARBON_EVENTS } from '../../data/radiocarbonEvents';
import { SOURCES } from '../../sources/registry';
import { createRadiocarbonStrip, stripPoints } from './radiocarbonStrip';

const real = data as Radiocarbon;

describe('the radiocarbon strip', () => {
  it('runs left to right across the years shown, scaled to fill the strip', () => {
    const points = stripPoints(real.curves.intcal20, -9699, 2026);
    expect(points.length).toBeGreaterThan(100);
    expect(points.length).toBeLessThanOrEqual(601);
    const xs = points.map(([x]) => x);
    expect(xs.every((x, i) => i === 0 || x > (xs[i - 1] ?? 0))).toBe(true);
    expect(Math.min(...points.map(([, y]) => y))).toBe(0);
    expect(Math.max(...points.map(([, y]) => y))).toBe(1);
    // The curves end in 1950: the line stops short of today.
    expect(xs.at(-1)).toBeLessThan(1);
  });

  it('updates the reading as the cursor moves and keeps the dated evidence on its own years', () => {
    const date = vi.fn();
    const strip = createRadiocarbonStrip(document.createElement('button'), date, vi.fn());
    const { root } = strip;
    const view = {
      curve: real.curves.intcal20,
      name: 'IntCal20',
      first: -9699,
      last: 2100,
      year: 1950,
      events: RADIOCARBON_EVENTS,
      eruptions: null,
    };
    strip.render(view);
    const value = root.querySelector('.curve-value');
    expect(value?.textContent).toBe('IntCal20 · -24.5 ‰');
    expect(root.querySelector('.radiocarbon-event')).not.toBeNull();
    expect(root.querySelector('.radiocarbon-plateau')).not.toBeNull();
    const line = root.querySelector('polyline');
    strip.render({ ...view, year: 2075 });
    expect(value?.textContent).toBe('IntCal20 · ends 1950');
    expect(root.querySelector('polyline')).toBe(line);
    const eruption = {
      year: 1800,
      latitude: 0,
      region: 'tropics' as const,
      sulfur: 1,
      sigma: 0.1,
      name: null,
      note: null,
    };
    strip.render({
      ...view,
      year: -60000,
      eruptions: [eruption, { ...eruption, year: 1815, name: 'Tambora' }],
    });
    expect(value?.textContent).toBe('IntCal20 · No reading');
    expect(root.querySelectorAll('.eruption')).toHaveLength(2);
    expect(root.querySelector('.is-named')?.getAttribute('data-eruption')).toBe('Tambora');
    root.querySelector<HTMLButtonElement>('.radiocarbon-date:last-child')?.click();
    expect(date).toHaveBeenCalledWith(view.curve, view.name);
    strip.render(null);
    expect(root.hidden).toBe(true);
  });

  it('marks events the site knows the sources of, in order', () => {
    for (const [index, event] of RADIOCARBON_EVENTS.entries()) {
      expect(event.from).toBeLessThanOrEqual(event.to);
      for (const source of event.sources) expect(SOURCES[source]).toBeDefined();
      const next = RADIOCARBON_EVENTS[index + 1];
      if (next !== undefined) expect(event.from).toBeLessThanOrEqual(next.from);
    }
  });
});
