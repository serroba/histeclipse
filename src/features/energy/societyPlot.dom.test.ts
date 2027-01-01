// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { Point } from '../../data/societyRates';
import { calendarYear, plot } from './societyPlot';

function point(year: number, power: number | null): Point {
  return { year, power, population: null, person: null, flag: '', note: '', breakBefore: false };
}

it('clamps calendar taps at the plot margins and snaps to the nearest year', () => {
  expect(calendarYear(0, 1990, 2024)).toBe(1990);
  expect(calendarYear(1, 1990, 2024)).toBe(2024);
  expect(calendarYear(0.5, 1990, 2024)).toBe(2005);
});

it.each([390, 1024])('keeps isolated zeros, gaps and separate origins at width %i', (width) => {
  vi.stubGlobal('innerWidth', width);
  try {
    const svg = plot(
      [
        { name: 'First', origin: 1950, points: [point(1950, 0), point(1952, 0)] },
        {
          name: 'Second',
          origin: 1990,
          points: [point(1990, 0), point(1991, null), point(1992, 0)],
        },
      ],
      'power',
      0,
      2,
      1,
      'GW',
    );
    expect(svg.getAttribute('viewBox')).toContain(width === 390 ? '336' : '760');
    expect(svg.querySelectorAll('circle')).toHaveLength(4);
    expect(svg.querySelector('path.left')?.getAttribute('d')).toEqual(
      svg.querySelector('path.right')?.getAttribute('d'),
    );
    expect(svg.outerHTML).not.toMatch(/NaN|Infinity/);
  } finally {
    vi.unstubAllGlobals();
  }
});
