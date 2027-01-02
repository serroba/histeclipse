// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { apolloComparison } from './apolloComparison';

it.each([
  ['eagle', 'The signal changed', 'steep slope', 'Armstrong steering Eagle'],
  ['falcon', 'A brighter patch', 'circled area', 'exhaust from Falcon'],
] as const)(
  'distinguishes observations and interpretations at %s',
  (site, observation, clue, inference) => {
    const guide = apolloComparison(site);
    const feedback = guide.querySelector('[aria-live]');
    const buttons = Array.from(guide.querySelectorAll('button'));
    expect(guide.hasAttribute('open')).toBe(false);
    expect(feedback?.textContent).toBe('');
    const observed = buttons.find((button) => button.textContent === observation);
    const interpreted = buttons.find(
      (button) =>
        button.textContent === (site === 'falcon' ? 'The engine at work' : 'A pilot took control'),
    );
    interpreted?.click();
    expect(feedback?.textContent).toContain('Interpretation');
    expect(feedback?.textContent).toContain(inference);
    observed?.click();
    expect(feedback?.textContent).toContain('Observation');
    expect(feedback?.textContent).toContain(clue);
    expect(feedback?.textContent).not.toContain(inference);
    expect(observed?.getAttribute('aria-pressed')).toBe('true');
    expect(interpreted?.getAttribute('aria-pressed')).toBe('false');
  },
);

it('lets the reader compare both sides of figure 5 without mixing in the exhaust interpretation', () => {
  const guide = apolloComparison('falcon');
  const [crew, orbiter] = guide.querySelectorAll<HTMLButtonElement>(
    '[aria-label="JAXA figure 5"] button',
  );
  crew?.click();
  expect(guide.textContent).toContain('AS15-82-11122');
  orbiter?.click();
  expect(guide.textContent).toContain('10-metre pixel');
  expect(crew?.getAttribute('aria-pressed')).toBe('false');
  expect(orbiter?.getAttribute('aria-pressed')).toBe('true');
});
