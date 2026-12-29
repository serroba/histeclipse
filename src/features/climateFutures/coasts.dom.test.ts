// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import index from '../../../public/data/sealevel-projections/index.json';
import type { LayerHost } from '../../globe/layerHost';
import { DEFAULT_CLIMATE, type CoastChoice } from '../../state/slices/climate';
import { coastPainter } from './coastTrace';
import { coasts } from './coasts';
import type { CoastField, SeaLevels } from './seaLevel';

vi.mock('./coastTrace', () => ({ coastPainter: vi.fn(() => vi.fn()) }));
beforeEach(() => {
  vi.clearAllMocks();
});

const shelf = { columns: 3, rows: 2, values: [-1, 5, -1, -1, 5, -1], lowest: 0 };
const height = (cm: number) => ({ kind: 'height', cm }) as const;

function setup() {
  const change = vi.fn();
  const report = vi.fn();
  const host = { historyPaint: () => ({ show: vi.fn() }) } as unknown as LayerHost;
  const page = coasts(host, change, report);
  const { root } = page;
  // Choosing a height or a warming outcome needs only terrain. Exercise missing path data.
  function show(coast: CoastChoice | null, year = 2074, sea: SeaLevels | null = null) {
    page.update({
      selection: { ...DEFAULT_CLIMATE, year, page: 'coasts', coast },
      point: { latitude: 10, longitude: 106 },
      fields: {
        sea,
        seaFailed: !sea,
        amoc: null,
        amocFailed: false,
        heat: null,
        heatFailed: false,
        temperature: null,
        precipitation: null,
      },
      topic: 'sea',
      thames: { plan: null, failed: false },
      heatWork: { maps: null, failed: false, at: () => null },
      index: null,
      data: null,
      failed: false,
      pathways: null,
      emissionsFailed: false,
      picked: true,
      shelf,
    });
  }
  function button(name: string) {
    const found = [...root.querySelectorAll('button')].find(
      (button) => !button.closest('[hidden]') && button.textContent === name,
    );
    if (!found) throw new Error('Missing button ' + name);
    return found;
  }
  return { root, change, report, show, button, page };
}

it('previews centimetres during a drag and moves the shore only on release or a key change', () => {
  const { root, change, report, show, button } = setup();
  show(null);
  button('Try a rise').click();
  expect(change).toHaveBeenCalledExactlyOnceWith({ coast: height(50) });
  show(height(50));
  expect(report).toHaveBeenLastCalledWith('What if +50 cm', 'global');
  expect(coastPainter).toHaveBeenCalledExactlyOnceWith(shelf, 0.5);
  const slider = root.querySelector<HTMLInputElement>('input[type=range]');
  if (!slider) throw new Error('Missing height control');
  expect([slider.min, slider.max, slider.step, slider.value]).toEqual(['0', '500', '1', '50']);
  for (const cm of ['51', '62', '73']) {
    slider.value = cm;
    slider.dispatchEvent(new Event('input'));
    show(height(50));
    expect(slider.getAttribute('aria-valuetext')).toBe(cm + ' cm');
    expect(root.textContent).toContain('Release to update the map');
  }
  expect(change).toHaveBeenCalledOnce();
  expect(coastPainter).toHaveBeenCalledOnce();
  slider.dispatchEvent(new Event('change'));
  expect(change).toHaveBeenLastCalledWith({ coast: height(73) });
  show(height(73));
  expect(root.textContent).toContain('Hypothetical global rise');
  expect(coastPainter).toHaveBeenLastCalledWith(shelf, 0.73);
  slider.value = '170';
  slider.dispatchEvent(new Event('input'));
  slider.dispatchEvent(new Event('pointercancel'));
  expect(slider.value).toBe('73');
  expect(change).toHaveBeenCalledTimes(2);
  button('500').click();
  expect(change).toHaveBeenLastCalledWith({ coast: height(500) });
  show(height(500));
  expect(button('500').getAttribute('aria-pressed')).toBe('true');
  expect(coastPainter).toHaveBeenLastCalledWith(shelf, 5);
  button('0').click();
  expect(change).toHaveBeenLastCalledWith({ coast: height(0) });
  show(height(0));
  expect(report).toHaveBeenLastCalledWith('Reference', 'reference');
  expect(coastPainter).toHaveBeenLastCalledWith(shelf, 0);
  button('Projection').click();
  expect(change).toHaveBeenLastCalledWith({ coast: null });
  show(null);
  expect(root.contains(slider)).toBe(false);
});

it('picks warming and a fixed assessment date without setting the year or path', () => {
  const { root, change, report, show, button } = setup();
  const warming = { kind: 'warming', degrees: 2, year: 2100 } as const;
  show(null);
  button('By warming').click();
  expect(change).toHaveBeenLastCalledWith({ coast: warming });
  show(warming);
  expect(report).toHaveBeenLastCalledWith('2°C · 2100 · +51 cm (40–69)', 'global');
  expect(coastPainter).toHaveBeenLastCalledWith(shelf, 0.51);
  expect(root.textContent).toContain('Global median 51 cm · likely 40 to 69 cm');
  expect(root.textContent).toContain('2081–2100 vs 1850–1900');
  expect(root.textContent).toContain('2100 vs 1995–2014');
  button('2050').click();
  expect(change).toHaveBeenLastCalledWith({ coast: { ...warming, year: 2050 } });
  show({ ...warming, year: 2050 });
  expect(coastPainter).toHaveBeenLastCalledWith(shelf, 0.2);
  button('4°C').click();
  expect(change).toHaveBeenLastCalledWith({ coast: { ...warming, year: 2050, degrees: 4 } });
  show({ ...warming, year: 2050, degrees: 4 });
  expect(button('4°C').getAttribute('aria-pressed')).toBe('true');
  expect(report).toHaveBeenLastCalledWith('4°C · 2050 · +22 cm (19–28)', 'global');
  show(null, 2050);
  button('By warming').click();
  expect(change).toHaveBeenLastCalledWith({ coast: { ...warming, year: 2050 } });
});

it('keeps projection switches for the way back, including a late regional result', async () => {
  const { root, show, report, page } = setup();
  const field: CoastField = () => ({ regional: null, reason: 'inland' });
  const sea = { index, maps: [], coastField: () => Promise.resolve(field) } as unknown as SeaLevels;
  show(null, 2100, sea);
  expect(report).toHaveBeenLastCalledWith('Global +56 cm (44–76)', 'global');
  const [stress, regional, reference] =
    root.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
  if (!stress || !regional || !reference) throw new Error('Missing projection controls');
  function check(box: HTMLInputElement) {
    box.checked = true;
    box.dispatchEvent(new Event('change'));
  }
  check(regional);
  expect(report).toHaveBeenLastCalledWith('No outline available.', 'none');
  show(height(200));
  await Promise.resolve();
  expect(report).toHaveBeenLastCalledWith('What if +200 cm', 'global');
  expect(coastPainter).toHaveBeenLastCalledWith(shelf, 2);
  show(null, 2100, sea);
  expect(report).toHaveBeenLastCalledWith('Regional · 2100', 'regional');
  check(stress);
  await Promise.resolve();
  expect(report).toHaveBeenLastCalledWith('Regional stress test · 2100', 'regional');
  check(reference);
  expect(report).toHaveBeenLastCalledWith('Reference', 'reference');
  page.update(null);
  expect(root.hidden).toBe(true);
});
