// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { lunarSample } from './lunarSample';

it('connects one numbered sample to the trench, the laboratory and two estimates of the eruption age', () => {
  const sample = lunarSample();
  const [site, lab, age, compare] = sample.querySelectorAll('button');
  const selected = () =>
    Array.from(sample.querySelectorAll('[aria-pressed="true"]'), (button) => button.textContent);
  const sources = () => Array.from(sample.querySelectorAll('a'), (link) => link.textContent);
  expect(selected()).toEqual(['Site']);
  expect(sources()).toEqual(['Station 4', 'trench photograph']);
  expect(sample.textContent).toContain('Station 4');
  expect(sample.textContent).toContain('74220');
  lab?.click();
  expect(selected()).toEqual(['Lab']);
  expect(sources()).toEqual(['Lunar Receiving Laboratory', 'An eruption']);
  expect(sample.textContent).toContain('Houston · 27 December 1972');
  expect(sample.textContent).toContain('titanium-rich glass');
  age?.click();
  expect(selected()).toEqual(['Age']);
  expect(sources()).toEqual(['isotope measurements']);
  expect(sample.textContent).toContain('3.60 ± 0.04 billion years');
  expect(sample.textContent).toContain('3.48 ± 0.03 billion');
  expect(sample.textContent).toContain('17 million years ago');
  expect(sample.textContent).not.toContain('1972');
  compare?.click();
  expect(selected()).toEqual(['Compare']);
  expect(sources()).toEqual(['Luna 16', 'Lunar meteorites', 'glass droplets']);
  expect(sample.textContent).toContain('Luna 16');
  expect(sample.textContent).toContain('Lunar meteorites');
  expect(sample.textContent).toContain('Earth’s volcanoes');
  site?.click();
  expect(selected()).toEqual(['Site']);
  expect(sample.textContent).toContain('Shorty crater');
});
