import { describe, expect, it } from 'vitest';

import type { Enso } from '../../data/enso';
import type { TemperatureRecords } from '../../data/temperatureRecords';
import { CHART_HEIGHT, CHART_WIDTH, recordsChart } from './chartModel';

const series = (id: string, kind: 'station and ship record' | 'reanalysis') => ({
  id,
  name: id,
  kind,
  sourceId: id,
  credit: id,
  source: 'https://example.org/',
  ownBaseline: '1961-1990',
  baseline: '1850-1900',
  shift: 0,
  note: 'n',
});

const RECORDS = {
  schemaVersion: 1,
  units: '°C',
  baseline: '1850–1900',
  lastYear: 1950,
  credit: 'c',
  source: [],
  range: 'r',
  series: [
    {
      ...series('a', 'station and ship record'),
      points: [
        [1850, -0.6, null, null],
        [1950, 1.8, null, null],
      ],
    },
    { ...series('b', 'reanalysis'), points: [[1900, 5, null, null]] },
  ],
  spread: [
    [1850, -0.6, -0.6, 1],
    [1950, 0, 1.8, 2],
  ],
} as const satisfies TemperatureRecords;

/** The years shown: the records' own. */
const ALL = { first: 1850, last: 1950 };

describe('the records chart', () => {
  it('Given two records, Then one line each, reanalyses told apart, values held to the axis', () => {
    const chart = recordsChart(RECORDS, ALL, 1900);
    expect(chart.lines).toEqual([
      {
        id: 'a',
        kind: 'record',
        d: `M0.0,${CHART_HEIGHT.toFixed(1)}L${CHART_WIDTH.toFixed(1)},0.0`,
      },
      { id: 'b', kind: 'reanalysis', d: 'M500.0,0.0' },
    ]);
    expect(chart.band).toBe('M0.0,300.0L1000.0,0.0L1000.0,225.0L0.0,300.0Z');
    expect(chart.zeroY).toBe(225);
    expect(chart.cursorX).toBe(500);
  });

  it('Given a year outside, or no spread, Then no cursor, and no band', () => {
    expect(recordsChart(RECORDS, ALL, 1800).cursorX).toBeNull();
    expect(recordsChart(RECORDS, ALL, 2000).cursorX).toBeNull();
    const empty = recordsChart({ ...RECORDS, spread: [] }, ALL, 1950);
    expect(empty.band).toBe('');
    // These records give no range of their own.
    expect(empty.ranges).toBe('');
  });

  it('Given a record with its own 95% range, Then a band as far as it reaches (#537)', () => {
    const [first] = RECORDS.series;
    const ranged: TemperatureRecords = {
      ...RECORDS,
      series: [
        {
          ...first,
          points: [
            [1850, 0, -0.6, 0.6],
            [1950, 0.6, 0, 1.2],
          ],
        },
      ],
    };
    expect(recordsChart(ranged, ALL, 1900).ranges).toBe(
      'M0.0,150.0L1000.0,75.0L1000.0,225.0L0.0,300.0Z',
    );
  });

  it('Given other years on the slider, Then each year lies under its place there (#2245)', () => {
    const chart = recordsChart(RECORDS, { first: 1750, last: 1950 }, 1900);
    expect(chart.lines[1]?.d).toBe('M750.0,0.0');
    expect(chart.cursorX).toBe(750);
    // Shown on the slider, but before any record: nothing to mark.
    expect(recordsChart(RECORDS, { first: 1750, last: 1950 }, 1800).cursorX).toBeNull();
    expect(recordsChart(RECORDS, { first: 1900, last: 1950 }, 1860).cursorX).toBeNull();
  });

  it('Given the ENSO indices, Then their episodes under the records, on the same years; none before', () => {
    expect(recordsChart(RECORDS, ALL, 1900).strips).toEqual([]);
    const enso = {
      indices: [
        {
          id: 'roni',
          episodes: [
            { phase: 'elNino', first: '1900-01', last: '1900-12', peak: 1, peakAt: '1900-06' },
          ],
        },
      ],
    } as unknown as Enso;
    // Ten pixels a year; the year's value sits at its middle, so 1900 runs from 495 to 505.
    const [strip] = recordsChart(RECORDS, ALL, 1900, enso).strips;
    expect(strip?.name).toBe('RONI');
    expect(strip?.episodes[0]?.phase).toBe('elNino');
    expect(strip?.episodes[0]?.x).toBeCloseTo(495);
    expect(strip?.episodes[0]?.width).toBeCloseTo(10);
  });
});
