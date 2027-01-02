// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { FAMOUS, type FamousObject } from '../famousObjects';
import { giantOf } from './giants';
import { atThisMass, giantStory } from './giantStory';
import { GIANT_WAYS, type GiantStretch } from './giantStretches';

function open(id: string, over: Partial<FamousObject> = {}) {
  const item = FAMOUS.find((one) => one.id === id);
  const giant = item && giantOf(item);
  if (!giant) throw new Error(id);
  const goes = { to: vi.fn<(stretch: GiantStretch | null) => void>(), weigh: vi.fn() };
  const { root, tell } = giantStory(giant, { ...item, ...over }, goes);
  const button = (text: string) => {
    const found = [...root.querySelectorAll('button')].find((b) => b.textContent === text);
    if (!found) throw new Error(`No button ${text}`);
    return found;
  };
  return { giant, root, tell, button, way: GIANT_WAYS[id] ?? [], ...goes };
}

it('tells of each stretch, how wide the view is, and how fast time goes by', () => {
  const { root, tell, way } = open('ton-618');
  expect(root.hidden).toBe(true);
  for (const stretch of way) {
    tell(stretch, stretch.stop, stretch.passed === true ? null : 20);
    expect(root.querySelector('h3')?.textContent).toBe(stretch.title);
    const scale = root.querySelector('.heart-scale')?.textContent ?? '';
    expect(scale).toContain('light-years wide');
    expect(scale.includes('1 second here is about 20 years')).toBe(stretch.passed !== true);
    expect(root.querySelector('.heart-credit') === null).toBe(stretch.passed === true);
  }
  tell(undefined, 1e7, null);
  expect(root.hidden).toBe(true);
});

it('leads on in from stop to stop, and all the way out', () => {
  const { tell, way, button, to } = open('phoenix-a');
  tell(way[0], 1.7e5, 1);
  button('Dust →').click();
  expect(to).toHaveBeenLastCalledWith(way[1]);
  button('← All the way out').click();
  expect(to).toHaveBeenLastCalledWith(null);
});

it('draws the first mass until another is picked, and always one', () => {
  const { root, tell, way, button, weigh } = open('ton-618');
  tell(way.at(-1), 0.46, 0.05);
  expect(button('66').getAttribute('aria-pressed')).toBe('true');
  expect(root.textContent).toContain('about 66 billion Suns');
  button('66').click();
  expect(weigh).not.toHaveBeenCalled();
  button('41').click();
  expect(weigh).toHaveBeenLastCalledWith(41);
  expect(button('66').getAttribute('aria-pressed')).toBe('false');
  expect(root.textContent).toContain('24 light-days wide');
  expect(root.textContent).toContain('some 250 Suns’ worth a year');
});

it('says what a mass makes of it: a disc’s heat where there is one', () => {
  const made = (id: string, billion: number) => {
    const giant = giantOf({ id });
    return giant && atThisMass(giant, billion);
  };
  expect(made('ton-618', 66)).toBe(
    'Its dark middle would look 39 light-days wide, and its disc would be 13,000 K at its hottest. The Sun’s face is 5,800 K.',
  );
  expect(made('holmberg-15a', 40)).toBe('Its dark middle would look 24 light-days wide.');
});

it('names a mass by its number where the card gives no words for it', () => {
  const { tell, way, button, root } = open('holmberg-15a', { estimates: [] });
  tell(way.at(-1), 0.2, 0.05);
  expect(button('40').getAttribute('aria-label')).toBe('40 billion Suns');
  expect(root.textContent).not.toContain('at its hottest');
});
