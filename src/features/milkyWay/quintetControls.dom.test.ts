// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { equatorial } from '../../globe/galaxyProjection';
import { aroundGroup, quintetControls } from './quintetControls';

const press = (root: HTMLElement, name: string) => {
  const button = [...root.querySelectorAll('button')].find((b) => b.textContent === name);
  if (button === undefined) throw new Error(name);
  button.click();
  return button;
};

describe('the Quintet’s controls', () => {
  it('turn the view, and set NGC 7318B on either side', () => {
    const turn = vi.fn();
    const place = vi.fn();
    const toFront = vi.fn();
    const root = quintetControls(turn, place, toFront);
    press(root, 'Go to NGC 7320');
    expect(toFront).toHaveBeenCalledOnce();
    press(root, 'From the side');
    press(root, 'From Earth');
    expect(turn.mock.calls).toEqual([['side'], ['earth']]);
    const front = press(root, 'Already in front');
    expect(place).toHaveBeenLastCalledWith('front');
    expect(front.getAttribute('aria-pressed')).toBe('true');
    const behind = press(root, 'Coming in from behind');
    expect(place).toHaveBeenLastCalledWith('behind');
    expect(front.getAttribute('aria-pressed')).toBe('false');
    expect(behind.getAttribute('aria-pressed')).toBe('true');
  });

  it('cite every side of the dispute', () => {
    const links = [...quintetControls(vi.fn(), vi.fn(), vi.fn()).querySelectorAll('a')].map(
      (a) => a.href,
    );
    expect(new Set(links).size).toBe(3);
  });

  it('stand as far off our line of sight as they say', () => {
    const at = { ra: 339, dec: 34 };
    const home = equatorial(at.ra, at.dec, -1);
    const degrees = (view: 'turned' | 'side') => {
      const [x, y, z] = aroundGroup(at, view);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1);
      return (Math.acos(home.x * x + home.y * y + home.z * z) * 180) / Math.PI;
    };
    expect(degrees('turned')).toBeCloseTo(50);
    expect(degrees('side')).toBeCloseTo(90);
  });
});
