// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type { loadLandmarks } from '../../data/scientificSources';
import { mountExplore } from '../explore';
import { openDistantGalaxies } from '.';

const load = vi.hoisted(() => vi.fn());
vi.mock('../../data/scientificSources', () => ({ loadLandmarks: load }));

const galaxy = {
  id: 'jades',
  name: 'JADES-GS-z14-0',
  redshift: 14.1793,
  ageGyr: 0.2903,
  lookbackGyr: 13.4957,
  comovingGly: 33.745,
  emissionGly: 2.22,
  reference: 'https://doi.org/10.3847/1538-4357/adbf1b',
};
const catalogue = {
  schemaVersion: 1,
  model: 'Flat ΛCDM',
  accessed: '2026-12-19',
  sources: ['redshiftStudy'],
  changes: 'Calculated distances.',
  units: 'Gyr and Gly',
  credit: 'Survey credit',
  licence: 'CC BY',
  records: [
    galaxy,
    {
      ...galaxy,
      id: 'example',
      name: 'Example',
      redshift: 1.6,
      ageGyr: 4.03,
      lookbackGyr: 9.75,
      comovingGly: 15.2,
      emissionGly: 5.85,
      reference: 'https://example.org/paper',
    },
  ],
} satisfies Awaited<ReturnType<typeof loadLandmarks>>;
const view = () => document.querySelector<HTMLDialogElement>('.distant-galaxies');
afterEach(() => {
  load.mockReset();
  document.body.replaceChildren();
});

it('waits for the Space entry and compares measured and inferred quantities on a common scale', async () => {
  load.mockResolvedValue(catalogue);
  const fetchJson = vi.fn();
  const part = mountExplore({
    insideEarth: vi.fn(),
    fetchJson,
    pick: vi.fn(),
    exoplanets: vi.fn(),
    cosmos: vi.fn(),
    investigation: vi.fn(),
    opener: { anchor: vi.fn(), query: vi.fn() },
    search: { open: vi.fn() },
    famous: document.createElement('button'),
    animals: { button: document.createElement('button'), storyLayers: [] },
    tree: { openTreeAt: vi.fn() },
  });
  document.body.append(part.button, ...part.dialogs);
  part.button.click();
  expect(part.discover('redshift')[0]?.label).toBe('Distant galaxies');
  expect(part.discover('quasars')[0]?.label).toBe('Distant galaxies');
  expect(load).not.toHaveBeenCalled();
  part.dialog.querySelector<HTMLButtonElement>('[data-destination="distant-galaxies"]')?.click();
  await vi.waitFor(() => {
    expect(view()?.textContent).toContain('290 million years old');
  });
  expect(load).toHaveBeenCalledWith(fetchJson);
  expect(view()?.textContent).toContain('14.1793');
  expect(view()?.textContent).toContain('13.50 billion years');
  expect(view()?.querySelector('a')?.href).toBe(galaxy.reference);
  expect(view()?.querySelector('details')?.textContent).toContain('Survey credit');
  expect(view()?.querySelector('details')?.textContent).toContain('2026-12-19 · Licence · CC BY');
  const select = view()?.querySelector('select');
  if (!select) throw new Error('Missing object selector');
  select.selectedIndex = 1;
  select.dispatchEvent(new Event('change'));
  expect(view()?.textContent).toContain('4.03 billion years old');
  expect(view()?.querySelector('meter')?.getAttribute('max')).toBe('33.745');
  expect(view()?.querySelector('meter')?.getAttribute('value')).toBe('5.85');
  expect(view()?.querySelector('a')?.href).toBe('https://example.org/paper');
  expect(load).toHaveBeenCalledOnce();
  view()?.querySelector('button')?.click();
  await vi.waitFor(() => {
    expect(view()).toBeNull();
  });
});

it('recovers a failed request and leaves a closed view closed when the result arrives late', async () => {
  let finish: (data: typeof catalogue) => void = vi.fn();
  const pending = new Promise<typeof catalogue>((resolve) => {
    finish = resolve;
  });
  load
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(catalogue)
    .mockReturnValueOnce(pending);
  openDistantGalaxies();
  await vi.waitFor(() => {
    expect(view()?.querySelector('[role="alert"]')).toBeTruthy();
  });
  view()?.querySelector<HTMLButtonElement>('div button')?.click();
  await vi.waitFor(() => {
    expect(view()?.querySelector('select')).toBeTruthy();
  });
  view()?.close();
  await vi.waitFor(() => {
    expect(view()).toBeNull();
  });
  openDistantGalaxies();
  await vi.waitFor(() => {
    expect(load).toHaveBeenCalledTimes(3);
  });
  const closed = view();
  closed?.close();
  finish(catalogue);
  await pending;
  await vi.waitFor(() => {
    expect(view()).toBeNull();
  });
  expect(closed?.querySelector('select')).toBeNull();
});
