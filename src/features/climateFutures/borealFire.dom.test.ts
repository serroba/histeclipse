// @vitest-environment happy-dom
import { it, expect } from 'vitest';
import { borealFire } from './borealFire';

it('includes fire-induced thaw emissions by default and updates both regions and their interpretation', () => {
  const root = borealFire(document.createElement('details'), document.createElement('details'));
  const values = () => [...root.querySelectorAll('td')].map((cell) => cell.textContent);
  const [include, exclude] = root.querySelectorAll('button');
  expect(values()).toEqual(['+0.35 ± 4.66', '−2.88 ± 4.17']);
  exclude?.click();
  expect(exclude?.getAttribute('aria-pressed')).toBe('true');
  expect(values()).toEqual(['−1.05 ± 4.60', '−3.25 ± 4.17']);
  expect(root.textContent).toContain('cooling average in both');
  include?.click();
  expect(values()[0]).toBe('+0.35 ± 4.66');
  expect(root.textContent).toContain('Alaska average towards warming');
});

/** The section in its own group, beside the fire weather it leads to. */
function besideFireWeather() {
  const fire = document.createElement('details');
  fire.append(document.createElement('summary'));
  const forests = document.createElement('details');
  const section = borealFire(fire, document.createElement('details'));
  forests.append(document.createElement('summary'), section);
  document.body.replaceChildren(forests, fire);
  const go = section.querySelector<HTMLButtonElement>('.boreal-weather');
  if (go === null) throw new Error('no way to the fire weather');
  return { fire, forests, go, back: () => fire.querySelector<HTMLButtonElement>('.boreal-back') };
}

it('Given the way to the fire weather, When taken and come back from, Then all is as it was', () => {
  const { fire, forests, go, back } = besideFireWeather();
  go.click();
  expect(fire.open).toBe(true);
  expect(document.activeElement).toBe(back());
  forests.open = false;
  back()?.click();
  expect(fire.open).toBe(false);
  expect(back()).toBeNull();
  expect(forests.open).toBe(true);
  expect(document.activeElement).toBe(go);
});

it('Given fire weather already open, When come back from, Then it stays open', () => {
  const { fire, go, back } = besideFireWeather();
  fire.open = true;
  go.click();
  // Asked for again while there: it still remembers it was open before.
  go.click();
  back()?.click();
  expect(fire.open).toBe(true);
});

it('Given the fire weather shut by hand, Then its way back goes with it, but not while open', () => {
  const { fire, go, back } = besideFireWeather();
  go.click();
  fire.dispatchEvent(new Event('toggle'));
  expect(back()).not.toBeNull();
  fire.open = false;
  fire.dispatchEvent(new Event('toggle'));
  expect(back()).toBeNull();
});

it('Given no fire weather for the place, Then the way there does nothing', () => {
  const { fire, go, back } = besideFireWeather();
  fire.setAttribute('hidden', '');
  go.click();
  expect(fire.open).toBe(false);
  expect(back()).toBeNull();
});
