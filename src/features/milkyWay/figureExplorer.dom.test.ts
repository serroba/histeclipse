// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import depths from '../../../public/data/figure-depths.json';
import sky from '../../../public/data/sky.json';
import names from '../../../public/data/star-names.json';
import { depthTable, type FigureDepths } from '../../data/figureDepths';
import type { Sky } from '../../data/sky';
import type { StarNames } from '../../data/starNames';
import type { CultureIndex } from '../../data/skyCultures';
import { defaultViewState, momentJulianDay } from '../../state/viewState';
import { takeStar } from '../../ui/starArrival';
import { exploreFigure } from './figureExplorer';
import { modernFigure, cultureFigure, type FigureInSpace } from './figureInSpace';
import { figureProjection } from './figureProjection';

function required<T>(value: T | null | undefined): T {
  if (value === undefined || value === null) throw new Error('Missing figure fixture');
  return value;
}

const table = depthTable(depths as unknown as FigureDepths);
const state = {
  ...defaultViewState(new Date('2026-01-15T13:00:00Z')),
  constellation: 'Ori',
  location: { latitude: -33.87, longitude: 151.21 },
};
const orion = required(modernFigure(sky as Sky, 'Ori', table));
const historical = import.meta.glob<CultureIndex>('../../../public/skycultures/*/index.json', {
  eager: true,
  import: 'default',
});

function check(figure: FigureInSpace) {
  const project = figureProjection(figure, [0, 0, 1]);
  for (const [w, h] of [
    [300, 510],
    [720, 260],
  ] as const) {
    for (const angle of [0, 1, 30, 60, 90]) {
      const dots = project(angle, w, h);
      if (
        dots.size !== figure.stars.length ||
        [...dots.values()].some(({ x, y }) => !(x >= 24 && x <= w - 24 && y >= 24 && y <= h - 24))
      )
        throw new Error('Off screen: ' + figure.name);
    }
  }
}

it('keeps every measured figure inside its field on tall and wide screens', () => {
  const ids = new Set(sky.constellations.map((f) => f.id));
  expect(ids.size).toBe(88);

  for (const id of ids) check(required(modernFigure(sky as Sky, id, table)));
  expect(Object.keys(historical)).toHaveLength(7);
  let drawn = 0;
  for (const file of Object.values(historical)) {
    for (const { id } of file.constellations) {
      const figure = cultureFigure(file, id.slice(id.lastIndexOf(' ') + 1), table);
      if (!figure) continue;
      drawn++;
      check(figure);
    }
  }
  expect(drawn).toBe(602);
});

it('separates two stars along one sightline, including at the zenith', () => {
  for (const axis of [
    [1, 0, 0],
    [0, 0, 1],
  ] as const) {
    const stars = [1, 2].map((hip) => ({
      ...required(orion.stars[0]),
      hip,
      lightYears: hip,
      position: axis.map((x) => x * hip) as [number, number, number],
    }));
    const project = figureProjection({ ...orion, stars }, axis);
    const earth = project(0, 400, 500);
    expect(earth.get(1)).toEqual(earth.get(2));
    const side = project(90, 400, 500);
    expect(required(side.get(1)).x).toBeLessThan(required(side.get(2)).x);
    expect(required(side.get(1)).y).toBeGreaterThan(required(side.get(2)).y);
  }
});

function open() {
  const go = { sky: vi.fn(), visit: vi.fn(), beside: vi.fn() };
  const close = exploreFigure(
    orion,
    state,
    momentJulianDay(state.time),
    names as unknown as StarNames,
    go,
  );
  const dialog = required(document.querySelector<HTMLDialogElement>('.figure-explorer'));
  const field = required(dialog.querySelector<HTMLElement>('.figure-field'));
  Object.defineProperties(field, { clientWidth: { value: 330 }, clientHeight: { value: 430 } });
  const slider = required(dialog.querySelector('input'));
  function move(value: string) {
    slider.value = value;
    slider.dispatchEvent(new Event('input'));
  }
  move('0');
  const click = (selector: string) => {
    required(dialog.querySelector<HTMLButtonElement>(selector)).click();
  };
  return { go, dialog, field, slider, move, close, click };
}

it('picks a close-up by HIP, leaving uncertain landmarks selectable without a spurious visit', () => {
  const { go, dialog, field, move, close, click } = open();
  expect(dialog.querySelectorAll('.is-belt')).toHaveLength(3);
  click('[aria-label^="Betelgeuse,"]');
  expect(dialog.querySelector('.figure-info')?.textContent).toContain('roughly');
  expect(dialog.querySelector('.figure-info')?.textContent).not.toContain('Visit star');
  click('[aria-label="Clear selection"]');
  move('67');
  click('[aria-label^="Rigel,"]');
  click('.figure-info button');
  expect(go.visit).toHaveBeenCalledWith(24436);
  expect(takeStar(document)).toBeDefined();
  click('[aria-label="Clear selection"]');
  field.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0 }));
  expect(dialog.querySelector('.figure-info')?.hasAttribute('hidden')).toBe(true);
  const label = required(dialog.querySelector<HTMLElement>('[aria-label^="Rigel,"]'));
  const [x, y] = required(label.style.transform.match(/[0-9.]+/g)).map(Number);
  field.dispatchEvent(new MouseEvent('click', { clientX: required(x), clientY: required(y) }));
  expect(dialog.querySelector('.figure-info strong')?.textContent).toBe('Rigel');
  dialog.dispatchEvent(new KeyboardEvent('keydown'));
  dialog.dispatchEvent(new Event('cancel'));
  expect(go.sky).toHaveBeenCalledOnce();
  close();
  expect(dialog.isConnected).toBe(false);
});

it('lets a slider interrupt a turn and respects reduced motion', () => {
  const { slider, click, move, close } = open();
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(33);
  click('.figure-turn');
  frames.mock.calls[0]?.[0](performance.now() + 800);
  expect(slider.valueAsNumber).toBeGreaterThan(0);
  click('.figure-turn');
  move('26');
  expect(slider.value).toBe('26');
  frames.mockRestore();
  const media = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  click('.figure-turn');
  expect(slider.value).toBe('0');
  click('.figure-turn');
  expect(slider.value).toBe('90');
  media.mockRestore();
  close();
});
