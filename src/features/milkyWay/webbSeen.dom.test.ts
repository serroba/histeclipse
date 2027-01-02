// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { WEBB_GALAXIES } from '../../data/webbGalaxies';
import { webbSeen } from './webbSeen';

afterEach(() => {
  vi.restoreAllMocks();
});

/** A screen wide enough for the picture to be open from the start, or not. */
function screen(wide: boolean) {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: wide } as MediaQueryList);
}

function seen(id: string): HTMLDetailsElement {
  const [fold] = webbSeen(id);
  if (!(fold instanceof HTMLDetailsElement)) throw new Error('Missing ' + id);
  return fold;
}

it('shows each galaxy’s picture with its story, credit and licence, where it is in the sky', () => {
  screen(true);
  for (const item of WEBB_GALAXIES) {
    const fold = seen(item.id);
    expect(fold.open).toBe(true);
    const image = fold.querySelector('img');
    expect(image?.src).toContain('pictures/webb/' + item.image + '.jpg');
    expect(image?.alt).toBe(item.alt);
    expect(fold.textContent).toContain(item.story);
    expect(fold.querySelector('figcaption')?.textContent).toBe(item.credit + ' · CC BY 4.0');
    expect(fold.querySelector('figcaption a')?.getAttribute('href')).toBe(
      'https://esawebb.org/images/' + item.image + '/',
    );
  }
});

it('says why the map’s redshift is not the one on the picture', () => {
  screen(true);
  expect(seen('jades-gs-z13-1-la').textContent).toContain('The chart labels the line at z = 13.05');
  const farthest = seen('mom-z14');
  expect(farthest.textContent).toContain('Redshift 14.44 · ');
  // Who measured it, and where.
  expect(farthest.querySelector('a[href="https://doi.org/10.33232/001c.156033"]')).not.toBeNull();
});

it('on a phone waits for a tap before it loads the picture, once', () => {
  screen(false);
  const fold = seen('mom-z14');
  expect(fold.open).toBe(false);
  expect(fold.querySelector('img')).toBeNull();
  fold.dispatchEvent(new Event('toggle'));
  expect(fold.querySelector('img')).toBeNull();
  fold.open = true;
  fold.dispatchEvent(new Event('toggle'));
  const image = fold.querySelector('img');
  expect(image).not.toBeNull();
  fold.open = false;
  fold.dispatchEvent(new Event('toggle'));
  fold.open = true;
  fold.dispatchEvent(new Event('toggle'));
  expect(fold.querySelectorAll('img')).toHaveLength(1);
  expect(fold.querySelector('img')).toBe(image);
});

it('has nothing to show for a quasar', () => {
  expect(webbSeen('3c-273')).toEqual([]);
});
