// @vitest-environment happy-dom
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import mammals from '../../../public/data/time-tree/mammals.json';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages } from '../../data/lineages';
import { arrange, type Loaded, type Moment } from './lineagesTree';
import {
  subject,
  relatives,
  pairSites,
  bins,
  sharedGroup,
  pairMoment,
  type Pair,
} from './organismPair';
import { comparisonControl } from './pairPanel';

let bats: Loaded, birds: Loaded;
beforeAll(() => {
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo = vi.fn();
      lineTo = vi.fn();
      arc = vi.fn();
      closePath = vi.fn();
    },
  );
  bats = arrange(parseLineages(mammals));
  birds = arrange(parseLineages(dinosaurs));
  vi.unstubAllGlobals();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('uses the nearest shared classification, retains the pick and keeps gaps empty', () => {
  const bat = subject(bats, 40675);
  const pair: Pair = [bat, subject(bats, 40671)];
  expect(sharedGroup(pair)).toBe('Vespertilionidae');
  expect(relatives(bats, bat.node.index)[0]).toEqual(bat);
  expect(bins(bat)).toEqual([10, 5, 0]);
  expect(pairSites(pair, 10).every((row) => row.length > 0)).toBe(true);
  const flight: Pair = [subject(birds, 39240), subject(bats, 40632)];
  expect(sharedGroup(flight)).toBe('Amniota');
  expect(pairSites(flight, 100)).toEqual([[], []]);
  expect(pairMoment(flight, 55).data).toBe(bats);
  expect(pairMoment(flight, 145).data).toBe(birds);
  expect(() => subject(bats, -1)).toThrow('Genus unavailable');
  expect(() => relatives({ ...bats, genera: [bat.node.index] }, -1)).toThrow('No second genus');
});
function setup() {
  const dlg = document.createElement('dialog');
  document.body.append(dlg);
  const prepare = vi.fn((group: string) => Promise.resolve(group === 'mammals' ? bats : birds));
  const follow = vi.fn();
  const start = vi.fn<() => Moment | null>(() => ({
    data: bats,
    at: 10,
    picked: subject(bats, 40675).node.index,
    site: undefined,
    living: [],
    pickedPath: null,
  }));
  const control = comparisonControl(dlg, prepare, () => '/terrain', start, follow);
  dlg.append(control.launch);
  const click = (label: string) => {
    const btn = Array.from(dlg.querySelectorAll('button')).find(
      (b) => b.textContent === label || b.getAttribute('aria-label') === label,
    );
    if (!btn) throw new Error(label);
    btn.click();
  };
  return { control, dlg, click, start, prepare, follow };
}
it('compares two mapped rows, swaps roles and continues at the chosen age', async () => {
  const pen = {
    setTransform: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    rect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    pen as unknown as CanvasRenderingContext2D,
  );
  const { control, dlg, click, follow, start } = setup();
  start.mockReturnValueOnce(null);
  control.launch.click();
  expect(control.back()).toBe(false);
  control.launch.click();
  click('Two bats');
  await vi.waitFor(() => {
    expect(dlg.textContent).toContain('Follow Eptesicus');
  });
  click('10 Ma ●■');
  expect(pen.arc).toHaveBeenCalled();
  expect(pen.rect).toHaveBeenCalled();
  dlg.querySelector('canvas')?.click();
  expect(dlg.textContent).toContain('reconstructed position');
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  click('Globe');
  click('0 Ma ●■');
  click('Rotate globe east');
  click('Map');
  click('Swap');
  click('5 Ma ●■');
  click('Remove Lasiurus');
  expect(follow).toHaveBeenCalledWith({ group: 'mammals', pick: 40671, at: 5 });
  expect(dlg.querySelector('.pair-panel')).toBeNull();
});
it('keeps the tree available during failed or superseded example requests', async () => {
  const { control, dlg, click, prepare, follow } = setup();
  control.launch.click();
  prepare.mockRejectedValueOnce(new Error('offline'));
  click('Bird and bat');
  await vi.waitFor(() => {
    expect(dlg.textContent).toContain('Try again');
  });
  click('Bird and bat');
  click('Swap');
  await Promise.resolve();
  await Promise.resolve();
  expect(dlg.textContent).not.toContain('Archaeopteryx');
  click('Bird and bat');
  await vi.waitFor(() => {
    expect(dlg.textContent).toContain('amniote ancestors');
  });
  expect(dlg.textContent).toContain('No shared');
  const slider = dlg.querySelector<HTMLInputElement>('input[type=range]');
  if (!slider) throw new Error('No clock');
  slider.value = '-100';
  slider.dispatchEvent(new Event('input'));
  expect(dlg.textContent).toContain('100 million years ago');
  click('55 Ma ■');
  click('Follow Icaronycteris');
  expect(follow).toHaveBeenCalledWith({ group: 'mammals', pick: 40632, at: 55 });
  control.launch.click();
  click('← Back to tree');
  expect(follow).toHaveBeenCalledOnce();
});
it('filters both slots without allowing a duplicate genus and cancels without navigating', () => {
  const { control, dlg, follow } = setup();
  control.launch.click();
  for (const [slot, name] of [
    ['second', 'Myotis'],
    ['first', 'Eptesicus'],
  ] as const) {
    const input = dlg.querySelector<HTMLInputElement>('[aria-label="Filter ' + slot + ' genus"]');
    const select = dlg.querySelector<HTMLSelectElement>('[aria-label="Choose ' + slot + ' genus"]');
    if (!input || !select) throw new Error('Missing chooser');
    input.value = 'xyz123';
    input.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    expect(select.textContent).toContain('No matches');
    input.value = name;
    input.dispatchEvent(new Event('input'));
    select.value = name === 'Myotis' ? '40678' : '40671';
    select.dispatchEvent(new Event('change'));
    expect(dlg.textContent).toContain('Follow ' + name);
  }
  expect(control.back()).toBe(true);
  expect(follow).not.toHaveBeenCalled();
});

it('shows one shared bin without implying continuous overlap and follows the globe selection', () => {
  const { control, dlg, start, follow, click } = setup();
  start.mockReturnValueOnce({
    data: bats,
    at: 0,
    picked: subject(bats, 83045).node.index,
    site: undefined,
    living: [],
    pickedPath: null,
  });
  control.launch.click();
  const second = dlg.querySelector<HTMLSelectElement>('[aria-label="Choose second genus"]');
  if (!second) throw new Error('Missing second slot');
  second.value = '40135';
  second.dispatchEvent(new Event('change'));
  expect(dlg.textContent).toContain('1 shared 5 Myr interval.');
  expect(dlg.textContent).toContain('Present day');
  expect(dlg.querySelector<HTMLInputElement>('input[type=range]')?.disabled).toBe(true);
  expect(dlg.textContent).not.toContain('Both are bats');
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  click('Globe');
  click('Follow Acrobates');
  expect(follow).toHaveBeenCalledWith({ group: 'mammals', pick: 40135, at: 0, globe: true });
});
