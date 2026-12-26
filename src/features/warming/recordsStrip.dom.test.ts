// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import ensoFile from '../../../public/data/enso/index.json';
import records from '../../../public/data/temperature-records/index.json';
import type { Enso } from '../../data/enso';
import type { TemperatureRecords } from '../../data/temperatureRecords';
import { recordsChart } from './chartModel';
import { createRecordsStrip } from './recordsStrip';

const data = records as unknown as TemperatureRecords;
const enso = ensoFile as unknown as Enso;
const names = data.series.map(({ id, name }) => ({ id, name }));

/** The years shown on the slider. */
const SHOWN = { first: 1850, last: 2025 };

describe('the records’ strip', () => {
  it('Given a year, Then a line per record, the band, the year marked, a key and the credits; null hides it', () => {
    const strip = createRecordsStrip();
    const { root } = strip;
    expect(root.hidden).toBe(true);
    strip.render({ chart: recordsChart(data, SHOWN, 2020), names, text: 'In 2020.', enso: null });
    expect(root.querySelector<HTMLElement>('.records-enso')?.hidden).toBe(true);
    expect(root.querySelectorAll('.enso-row')).toHaveLength(0);
    expect(root.hidden).toBe(false);
    expect(root.querySelectorAll('.records-line')).toHaveLength(6);
    expect(root.querySelectorAll('.records-line.is-reanalysis')).toHaveLength(2);
    expect(root.querySelector('.records-band')).not.toBeNull();
    // Their own ranges, behind where they spread (#537); none where none is given.
    expect(root.querySelector('.records-ranges + .records-band')).not.toBeNull();
    const bare = createRecordsStrip();
    const chart = { ...recordsChart(data, SHOWN, 2020), ranges: '' };
    bare.render({ chart, names, text: '', enso: null });
    expect(bare.root.querySelector('.records-ranges')).toBeNull();
    expect(root.querySelectorAll('.records-cursor')).toHaveLength(1);
    expect(root.querySelectorAll('.records-key li')).toHaveLength(6);
    expect(root.textContent).toContain('In 2020.');
    const svg = root.querySelector('svg');
    strip.render({ chart: recordsChart(data, SHOWN, 2020), names, text: 'Again.', enso: null });
    expect(root.querySelector('svg')).toBe(svg);
    strip.render({
      chart: recordsChart(data, SHOWN, 2016, enso),
      names,
      text: 'In 2016.',
      enso: 'In 2016, El Niño.',
    });
    expect(root.querySelector<HTMLElement>('.records-enso')?.hidden).toBe(false);
    expect(root.textContent).toContain('In 2016, El Niño.');
    expect(root.querySelectorAll('.enso-row')).toHaveLength(2);
    expect(root.querySelectorAll('.enso-mark')).toHaveLength(2);
    strip.render({ chart: recordsChart(data, SHOWN, 1700), names, text: 'Outside.', enso: null });
    expect(root.querySelectorAll('.enso-mark')).toHaveLength(0);
    expect(root.querySelectorAll('.records-cursor')).toHaveLength(0);
    strip.render(null);
    expect(root.hidden).toBe(true);
  });
});
