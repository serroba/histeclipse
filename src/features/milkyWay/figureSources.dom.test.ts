// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { loadGaiaStars, type GaiaStars } from '../../data/gaiaStars';
import { figureSources } from './figureSources';
import { gaiaSample } from './gaiaSample';

vi.mock('../../data/gaiaStars', () => ({ loadGaiaStars: vi.fn() }));

const sample: GaiaStars = {
  count: 1,
  reach: 10000,
  positions: new Float32Array([42, 17, 9]),
  absolute: new Float32Array([1]),
  colour: new Float32Array([0.1]),
  hipparcos: [0],
};

function setup() {
  const draw = vi.fn();
  const load = vi.fn<() => Promise<GaiaStars | null>>().mockResolvedValue(sample);
  const panel = figureSources(load, draw);
  function pick(text: string) {
    const choice = Array.from(panel.choices.querySelectorAll('button')).find(
      (b) => b.textContent === text,
    );
    if (!choice) throw new Error('missing control');
    choice.click();
  }
  const active = () => panel.choices.querySelector('[aria-pressed="true"]')?.textContent;
  return { ...panel, load, draw, pick, active };
}

it('downloads only on request, honours the latest choice and compares instantly after arrival', async () => {
  const { pick, active, load, source, status } = setup();
  expect(active()).toBe('Model');
  expect(load).not.toHaveBeenCalled();
  pick('Gaia');
  pick('Both');
  expect(status.textContent).toContain('Loading');
  expect(active()).toBe('Model');
  await Promise.resolve();
  expect(active()).toBe('Both');
  expect(status.textContent).toContain('10,000 ly');
  expect(source.sample).toBe(sample);
  pick('Model');
  expect(active()).toBe('Model');
  pick('Gaia');
  expect(active()).toBe('Gaia');
  expect(load).toHaveBeenCalledOnce();
});
it('never labels the model as Gaia on failure and allows a deliberate retry', async () => {
  const { pick, load, status, active } = setup();
  load.mockResolvedValueOnce(null);
  pick('Both');
  await Promise.resolve();
  expect(active()).toBe('Model');
  expect(status.textContent).toContain('retry');
  pick('Gaia');
  await Promise.resolve();
  expect(active()).toBe('Gaia');
  expect(status.textContent).toContain('of the Sun');
});
it('does not override a cancelled comparison or paint after closing', async () => {
  const panel = setup();
  panel.pick('Gaia');
  panel.pick('Model');
  await Promise.resolve();
  expect(panel.active()).toBe('Model');
  expect(panel.status.textContent).toContain('Hipparcos');
  const late = setup();
  late.pick('Both');
  late.dispose();
  await Promise.resolve();
  expect(late.draw).not.toHaveBeenCalled();
});
it('shares pending and verified files across observers, evicting a failed attempt', async () => {
  const request = vi.fn();
  vi.mocked(loadGaiaStars)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(sample);
  const first = gaiaSample(request);
  expect(gaiaSample(request)).toBe(first);
  expect(await first).toBeNull();
  expect(await gaiaSample(request)).toBe(sample);
  expect(await gaiaSample(request)).toBe(sample);
  expect(loadGaiaStars).toHaveBeenCalledTimes(2);
});
