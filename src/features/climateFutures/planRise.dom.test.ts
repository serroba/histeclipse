// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import index from '../../../public/data/sealevel-projections/index.json';
import { planRise, riseView } from './planRise';
import type { SeaLevels } from './seaLevel';

/** The sea point nearest the river's mouth, painted with a median and its likely range. */
function sea(paths: readonly (readonly [scenario: string, r: number, g: number, b: number])[]) {
  const maps = paths.map(([scenario, r, g, b]) => {
    const pixels = new Uint8ClampedArray(361 * 181 * 4);
    pixels.set([r, g, b, 255], 4 * ((90 - 52) * 361 + 181 + 1));
    return { scenario, year: 2100, pixels };
  });
  return { index, maps } as unknown as SeaLevels;
}

/** Each row's words, and whether it has a bar. */
const rows = (root: HTMLElement) =>
  [...root.querySelectorAll('.plan-rise-rows li')].map((row) => [
    ...[...row.children].map((part) => part.textContent).filter((text) => text !== ''),
    row.querySelector('.thames-track') === null ? 'no bar' : 'bar',
  ]);

describe('the plan’s rise beside the path’s, under a step (#2398)', () => {
  it('draws the plan’s bar and the path picked’s, with its likely range', () => {
    const rise = planRise();
    rise.update({ sea: sea([['SSP2-4.5', 90, 80, 100]]), failed: false, paths: ['SSP2-4.5'] });
    const list = rise.root.querySelector('.plan-rise-rows');
    expect(list?.getAttribute('aria-label')).toBe('Sea rise by 2100 at the river’s mouth');
    expect(rows(rise.root)).toEqual([
      ['Sea rise the plan allows for', '115 cm', 'by 2100', 'bar'],
      ['Intermediate path, here', '53 cm', 'likely 14 to 92', 'bar'],
    ]);
    // Only the path's bar has the line of its range; where "here" is, the row says when asked.
    expect(rise.root.querySelectorAll('.thames-range')).toHaveLength(1);
    expect(list?.querySelector<HTMLElement>('li:last-child')?.title).toContain('river’s mouth');
    expect(rise.root.querySelector('.plan-rise-status')?.hasAttribute('hidden')).toBe(true);
  });

  it('keeps the note of the years each counts from with the bars, with its sources', () => {
    const { root } = planRise();
    expect(root.textContent).toContain('Counted from 1981–2000 (plan), 1995–2014 (paths).');
    expect([...root.querySelectorAll('a')].map((link) => link.textContent)).toEqual([
      '1981–2000',
      'plan',
      'paths',
    ]);
  });

  it('draws both paths while two are compared, and says where the maps leave one out', () => {
    const rise = planRise();
    const loaded = sea([['SSP5-8.5', 104, 90, 120]]);
    rise.update({ sea: loaded, failed: false, paths: ['SSP5-8.5', 'SSP3-7.0'] });
    expect(rows(rise.root)).toEqual([
      ['Sea rise the plan allows for', '115 cm', 'by 2100', 'bar'],
      ['Very high path, here', '108 cm', 'likely 53 to 171', 'bar'],
      // No figure is borrowed from another path, and no bar is drawn.
      ['High path, here', 'no estimate', 'no bar'],
    ]);
  });

  it('says that the paths’ sea levels are on their way, or did not come', () => {
    const rise = planRise();
    const status = () => rise.root.querySelector<HTMLElement>('.plan-rise-status');
    rise.update({ sea: null, failed: false, paths: ['SSP2-4.5'] });
    expect(status()?.textContent).toBe('Loading the paths’ sea levels…');
    expect(status()?.hidden).toBe(false);
    expect(rows(rise.root)).toEqual([]);
    rise.update({ sea: null, failed: true, paths: ['SSP2-4.5'] });
    expect(status()?.textContent).toBe('Could not load the paths’ sea levels.');
  });

  it('reads the view from the sea’s file as far as it has come, and the paths picked', () => {
    const loaded = sea([]);
    const file = (value: SeaLevels | null, status: 'idle' | 'failed') => ({
      value: () => value,
      status: () => status,
    });
    expect(riseView(file(null, 'failed'), { scenario: 'SSP2-4.5', compare: null })).toEqual({
      sea: null,
      failed: true,
      paths: ['SSP2-4.5'],
    });
    expect(riseView(file(loaded, 'idle'), { scenario: 'SSP1-2.6', compare: 'SSP5-8.5' })).toEqual({
      sea: loaded,
      failed: false,
      paths: ['SSP1-2.6', 'SSP5-8.5'],
    });
  });
});
