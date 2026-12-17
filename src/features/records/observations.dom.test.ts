// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { investigation } from './investigation';
import { lineThree } from './lineThree';
import { sensitivityPanel } from './sensitivityPanel';

function reading(eighth = false) {
  const v = investigation(588, 0, { anchors: true, eighth, filter: 'moon' }).check(testSky)[0];
  if (v?.observation.kind !== 'position' || v.date === null) throw new Error('Line 3');
  return { date: v.date, observation: v.observation };
}
const polar = { ...testSky, place: { latitude: 90, longitude: 0 } };
function expand(root: HTMLElement) {
  if (!(root instanceof HTMLDetailsElement)) throw new Error('Expected disclosure');
  document.body.replaceChildren(root);
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
}
it('reveals the daytime crossing and lets the reader visit it or return to sunset', () => {
  const visit = vi.fn();
  const { date, observation } = reading();
  const panel = lineThree(testSky, date, observation.reference, visit);
  expand(panel);
  const press = (label: string) => {
    const button = [...panel.querySelectorAll('button')].find((b) => b.textContent === label);
    if (!button) throw new Error(label);
    button.click();
  };
  press('Find one cubit west');
  expect(panel.querySelector('output')?.textContent).toContain('before sunset');
  press('View this sky');
  expect(visit).toHaveBeenCalledOnce();
  press('Sunset');
  expect(panel.querySelector('output')?.textContent).toContain('Sunset');
  press('+90 min');
  expect(panel.querySelector('output')?.textContent).toContain('east');
  const before = lineThree(testSky, date - 1, observation.reference, visit);
  expand(before);
  expect(before.textContent).toContain('does not reach');
  expect(lineThree(polar, date, observation.reference, visit).textContent).toContain('unavailable');
});

it(
  'rejects malformed, duplicate and out-of-range dates and computes a new trial',
  { timeout: 30000 },
  async () => {
    const { date, observation } = reading();
    const panel = sensitivityPanel(testSky, observation, date);
    expand(panel);
    const submit = (value: string) => {
      const input = panel.querySelector('input');
      if (!input) throw new Error('Missing date');
      input.value = value;
      panel.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    };
    for (const value of ['not a date', '0-01-01', '4001-02-01', '568-02-30']) {
      submit(value);
      expect(panel.textContent).toContain('valid Julian date');
    }
    submit('588-05-10');
    expect(panel.textContent).toContain('Already listed');
    submit('568-04-29');
    await vi.waitFor(
      () => {
        expect(panel.textContent).toContain('Sampled every 10 minutes');
      },
      {
        timeout: 20000,
      },
    );
    expect(panel.textContent).toContain('7 of 7 trials');
    expect(panel.textContent).toContain('0 of 7 trials');
    expect(panel.querySelectorAll('tbody')).toHaveLength(4);
    const disclosure = panel as HTMLDetailsElement;
    disclosure.open = false;
    disclosure.dispatchEvent(new Event('toggle'));
    disclosure.open = true;
    disclosure.dispatchEvent(new Event('toggle'));
    expect(panel.querySelectorAll('tbody')).toHaveLength(4);
    panel.remove();
    panel.querySelector('button')?.click();
    expect(panel.querySelector('button')?.hidden).toBe(true);
  },
);

it(
  'keeps unavailable and failed trials distinct from a measured miss',
  { timeout: 20000 },
  async () => {
    const { date, observation } = reading();
    const panel = sensitivityPanel(polar, { ...observation, id: 'another-position' }, date);
    expand(panel);
    await vi.waitFor(
      () => {
        expect(panel.textContent).toContain('Sampled every 10 minutes');
      },
      { timeout: 8000 },
    );
    expect(panel.textContent).toContain('unavailable');
    panel.querySelector('button')?.click();
    await vi.waitFor(
      () => {
        expect(panel.textContent).toContain('Sampled every minute');
      },
      { timeout: 8000 },
    );
    const failed = sensitivityPanel(
      {
        ...testSky,
        deltaT: () => {
          throw new Error('No ΔT');
        },
      },
      observation,
      date,
    );
    expand(failed);
    await vi.waitFor(() => {
      expect(failed.textContent).toContain('No ΔT');
    });
  },
);
