// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { CENTRAL_BLACK_HOLES, type WeighedMass } from '../centralBlackHoles';
import { M87_WAY_IN, type Stretch } from './m87Story';
import { heartStory } from './story';

const hole = CENTRAL_BLACK_HOLES['m87'];
if (!hole) throw new Error('Missing M87');
const [jet, between, base, ring] = M87_WAY_IN;
if (!jet || !between || !base || !ring) throw new Error('Missing a stretch');

const to = vi.fn<(stretch: Stretch | null) => void>();
const pick = vi.fn<(mass: WeighedMass | null) => void>();
const open = () => heartStory(hole, { to, pick });
const button = (root: HTMLElement, text: string) => {
  const found = [...root.querySelectorAll('button')].find((b) => b.textContent.includes(text));
  if (!found) throw new Error(`No button ${text}`);
  return found;
};

beforeEach(() => {
  to.mockClear();
  pick.mockClear();
});

it('tells of each stretch as the view gets to it, and is gone at the whole galaxy', () => {
  const { root, tell } = open();
  const corner = document.createElement('div');
  corner.append(root);
  expect(root.hidden).toBe(true);
  for (const stretch of M87_WAY_IN) {
    corner.scrollTop = 40;
    tell(stretch, 12);
    expect(root.hidden).toBe(false);
    expect(root.querySelector('h3')?.textContent).toBe(stretch.title);
    expect(corner.scrollTop).toBe(0);
    if (stretch.credit !== undefined) {
      const credit = root.querySelector('.heart-credit');
      expect(credit?.textContent).toContain(stretch.credit);
      expect(credit?.textContent).toContain('CC BY 4.0');
      expect(credit?.querySelector('a')?.href).toMatch(/^https:\/\/www\.eso\.org\//);
    } else expect(root.querySelector('.heart-credit')).toBeNull();
  }
  tell(undefined, 40_000);
  expect(root.hidden).toBe(true);
});

it('keeps up with how wide the view is without telling the stretch again', () => {
  const { root, tell } = open();
  tell(jet, 6600);
  const words = root.querySelector('.heart-body p');
  tell(jet, 5300);
  expect(root.querySelector('.heart-scale')?.textContent).toContain('5,300 light-years wide');
  expect(root.querySelector('.heart-body p')).toBe(words);
});

it('leads on past the stretch with no picture, and back to the whole galaxy', () => {
  const { root, tell } = open();
  tell(jet, 6600);
  button(root, base.name).click();
  expect(to).toHaveBeenLastCalledWith(base);
  tell(base, 0.4);
  button(root, ring.name).click();
  expect(to).toHaveBeenLastCalledWith(ring);
  tell(ring, 0.03);
  button(root, 'Whole galaxy').click();
  expect(to).toHaveBeenLastCalledWith(null);
  expect(root.querySelectorAll('.sky-actions button')).toHaveLength(1);
});

it('gives every mass of M87’s black hole with who found it, none chosen', () => {
  const { root, tell } = open();
  tell(ring, 0.03);
  const masses = [...root.querySelectorAll<HTMLButtonElement>('.heart-masses button')];
  const told = root.querySelector('.heart-mass-told');
  expect(masses).toHaveLength(hole.mass.values.length);
  expect(masses.every((b) => b.getAttribute('aria-pressed') === 'false')).toBe(true);
  expect(told?.textContent).toBe('');
  for (const [index, mass] of hole.mass.values.entries()) {
    masses[index]?.click();
    expect(pick).toHaveBeenLastCalledWith(mass);
    expect(told?.textContent).toContain(mass.value);
    expect(told?.textContent).toContain(mass.method);
    expect(told?.querySelector('a')?.href).toMatch(/^https:\/\/doi\.org\//);
    expect(masses.map((b) => b.getAttribute('aria-pressed') === 'true').indexOf(true)).toBe(index);
  }
  masses.at(-1)?.click();
  expect(pick).toHaveBeenLastCalledWith(null);
  expect(told?.textContent).toBe('');
  const why = root.querySelector('details')?.textContent;
  expect(why).toContain('343 times');
  expect(why).toContain('does not spin');
});
