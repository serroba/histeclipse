// @vitest-environment happy-dom
import * as v from 'valibot';
import { expect, it, vi } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import { ThamesAreasSchema } from '../../data/thamesAreas';
import { closeOver, wholeThames } from './thamesRisk';
import { thamesWhere } from './thamesWhere';

const plan = v.parse(ThamesAreasSchema, file);

function setup() {
  const go = vi.fn();
  const { see, nodes, update } = thamesWhere(go);
  const root = document.createElement('div');
  root.append(see, ...nodes);
  const button = (name: string) =>
    [...root.querySelectorAll('button')].find(({ textContent }) => textContent === name);
  return { go, root, update, button };
}

it('waits for the areas, and says when they do not come', () => {
  const { root, update, button } = setup();
  update({ file: { plan: null, failed: false }, pin: null });
  expect(root.textContent).toContain('Loading the areas…');
  expect(button('See the plan’s 23 areas from above')?.disabled).toBe(true);
  update({ file: { plan: null, failed: true }, pin: null });
  expect(root.textContent).toContain('Could not load the areas.');
});

it('goes to them all or to one, and keeps a list open as the years play', () => {
  const { go, root, update, button } = setup();
  const view = { file: { plan, failed: false }, pin: null };
  update(view);
  button('See the plan’s 23 areas from above')?.click();
  expect(go).toHaveBeenLastCalledWith(wholeThames(window.innerWidth > window.innerHeight));
  const lists = [...root.querySelectorAll('details')];
  expect(lists.map((list) => list.querySelector('summary')?.textContent)).toEqual([
    expect.stringContaining('Less risk than today · 8 areas'),
    expect.stringContaining('The same risk as today · 11 areas'),
    expect.stringContaining('More risk than today · 4 areas'),
  ]);
  const greenwich = plan.areas.find(({ name }) => name === 'Greenwich');
  if (greenwich === undefined) throw new Error('no Greenwich');
  button('Greenwich')?.click();
  expect(go).toHaveBeenLastCalledWith(closeOver(greenwich), greenwich);
  update(view);
  expect(root.querySelector('details')).toBe(lists[0]);
});

it('tells the area a pin is in, and nothing of one elsewhere', () => {
  const { root, update } = setup();
  const file = { plan, failed: false };
  update({ file, pin: { latitude: 51.522, longitude: 0.58 } });
  expect(root.textContent).toContain('Your pin is in Canvey Island');
  update({ file, pin: { latitude: 0, longitude: 0 } });
  expect(root.textContent).not.toContain('Your pin');
});
