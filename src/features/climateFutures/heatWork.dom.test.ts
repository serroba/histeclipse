// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { heatWork, type HeatWorkView } from './heatWork';
import type { HeatWorkFile } from './heatWorkGlobe';

const image = {} as HTMLImageElement;
const maps = {
  levels: [228, 362, 547, 789].map((lost, warmer) => ({
    warmer,
    lost,
    wonBack: 30 - 2 * warmer,
    money: 670 * (warmer + 1),
    image,
  })),
};
const loaded: HeatWorkFile = {
  maps,
  failed: false,
  at: () => [256, 381, 544, 745].map((lost) => ({ lost, won: lost / 4 })),
};
const view: HeatWorkView = {
  file: loaded,
  year: 2060,
  passed: 2,
  point: { latitude: 28.6, longitude: 77.2 },
  picked: true,
};

it('compares the place’s hours over the levels, and marks the one on the globe', () => {
  const story = heatWork();
  story.update(view);
  const rows = [...story.root.querySelectorAll('.heat-bars li')];
  expect(rows.map((row) => row.querySelector('strong')?.textContent)).toEqual([
    '256 hours',
    '381 hours',
    '544 hours',
    '745 hours',
  ]);
  expect(rows.map((row) => row.classList.contains('is-shown'))).toEqual([
    false,
    true,
    false,
    false,
  ]);
  // 2001–2020 is worked out from measured weather; the rest is projected.
  expect(rows.map((row) => row.classList.contains('is-projected'))).toEqual([
    false,
    true,
    true,
    true,
  ]);
  const widths = [...(rows[3]?.querySelectorAll<HTMLElement>('.heat-track span') ?? [])];
  expect(widths.map((each) => each.style.width)).toEqual(['75.0%', '25.0%']);
  expect(story.root.textContent).toContain('Hours lost in a year at your pin');
  expect(story.root.textContent).toContain('Here it would win back 25% in 2001–2020');
  expect(story.root.querySelector('.heat-world tbody')?.textContent).toContain('$670 billion');
  expect(story.root.textContent).toContain('This is not a forecast');
});

it('keeps a mild place’s bars short', () => {
  const story = heatWork();
  const at = () => [0, 1, 2, 3.65].map((lost) => ({ lost, won: 0 }));
  story.update({ ...view, file: { ...loaded, at }, picked: false });
  const last = [...story.root.querySelectorAll<HTMLElement>('.heat-lost')].at(-2);
  expect(last?.style.width).toBe('1.0%');
  expect(story.root.textContent).toContain('at the globe’s centre');
  expect(story.root.textContent).not.toContain('Here it would');
});

it('says when the maps are on their way, did not come, or have nothing for the place', () => {
  const story = heatWork();
  const none: HeatWorkFile = { maps: null, failed: false, at: () => null };
  story.update({ ...view, file: none });
  expect(story.root.querySelector('[role=status]')?.textContent).toContain('Loading');
  expect(story.root.querySelector<HTMLElement>('details')?.hidden).toBe(true);
  story.update({ ...view, file: { ...none, failed: true } });
  expect(story.root.querySelector('[role=status]')?.textContent).toContain('Could not load');
  story.update({ ...view, file: { ...none, maps } });
  expect(story.root.querySelector('[role=status]')?.textContent).toContain('this is sea');
  expect(story.root.querySelector<HTMLElement>('.heat-bars')?.hidden).toBe(true);
});
