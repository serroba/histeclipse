// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import stacks from '../../../public/data/holocene-stacks/index.json';
import measured from '../../../public/data/holocene-temperature.json';
import cmip from '../../../public/data/natural-forcing/solar-cmip6.json';
import sun from '../../../public/data/natural-forcing/solar-holocene.json';
import haze from '../../../public/data/natural-forcing/volcanic-aod-holvol.json';
import eruptions from '../../../public/data/natural-forcing/volcanic-evolv2k.json';
import { loadHoloceneTemperature } from '../../data/holoceneTemperature';
import { holoceneComparisons } from './holoceneComparisons';
import { naturalForcing } from './naturalForcing';

const files: Record<string, unknown> = {
  temperature: measured,
  'data/holocene-stacks/index.json': stacks,
  'data/natural-forcing/solar-cmip6.json': cmip,
  'data/natural-forcing/solar-holocene.json': sun,
  'data/natural-forcing/volcanic-aod-holvol.json': haze,
  'data/natural-forcing/volcanic-evolv2k.json': eruptions,
};
const serve = (url: string) => Promise.resolve(Response.json(files[url]));
const temperature = await loadHoloceneTemperature('temperature', serve);

it('aligns observed temperature with the historical solar record and leaves the reconstruction separate', async () => {
  const [modern, observed, ancient] = await naturalForcing(
    'data/natural-forcing/',
    serve,
    temperature,
  );
  for (const plot of [modern, observed]) {
    expect(plot?.querySelector('.trace')?.getAttribute('d')?.split('L')).toHaveLength(165);
    expect(plot?.textContent).toContain('2014');
  }
  expect(modern?.querySelector('.spread')).toBeNull();
  expect(observed?.querySelector('.spread')).not.toBeNull();
  expect(ancient?.textContent).toContain('22-year means');
  expect(ancient?.querySelector('.spread')?.getAttribute('d')).toMatch(/^M.*Z$/);
});

it('keeps annual optical depth distinct from individual sulfur releases and their error bars', async () => {
  const plots = await naturalForcing('data/natural-forcing/', serve, temperature);
  const [, , , depth, events] = plots;
  expect(depth?.querySelector('.trace')?.getAttribute('d')?.split('L')).toHaveLength(
    haze.global.length,
  );
  expect(events?.querySelectorAll('.release')).toHaveLength(eruptions.sulfur.length);
  expect(events?.querySelectorAll('.sigma')).toHaveLength(eruptions.sigma.length);
  expect(events?.querySelector('.trace')).toBeNull();
  expect(events?.textContent).toContain('Tambora');
  for (const plot of plots) expect(plot.innerHTML).not.toMatch(/NaN|Infinity/);
});

it('loads the requested comparison only and reuses the chapter’s temperature record', async () => {
  const fetchJson = vi.fn(serve);
  const [records, drivers] = holoceneComparisons((file) => 'data/' + file, fetchJson, temperature);
  if (!records || !drivers) throw new Error('Missing comparison');
  expect(fetchJson).not.toHaveBeenCalled();
  drivers.open = true;
  await vi.waitFor(() => {
    expect(drivers.querySelectorAll('figure')).toHaveLength(5);
  });
  expect(fetchJson).toHaveBeenCalledTimes(4);
  expect(records.querySelector('figure')).toBeNull();
  records.open = true;
  await vi.waitFor(() => {
    expect(records.querySelectorAll('figure')).toHaveLength(2);
  });
  expect(fetchJson).toHaveBeenCalledTimes(5);
});
