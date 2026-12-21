// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import famous from '../../../public/data/famous-eclipses.json';
// Catalogue records as the site serves them (their schema is tested with the loaders).
import lunarCentury from '../../../public/data/lunar/2000.json';
import solarCentury from '../../../public/data/solar/2000.json';
import type { FamousEclipse } from '../../data/famousEclipses';
import type { LunarEclipse } from '../../data/lunarCatalog';
import type { SolarEclipse } from '../../data/solarCatalog';
import { createEclipseCard } from './eclipseCard';

/** The record nearest a TT Julian Day. */
function nearest<T extends { readonly jdTT: number }>(records: readonly T[], jdTT: number): T {
  const found = records.find((record) => Math.abs(record.jdTT - jdTT) < 1);
  if (found === undefined) throw new Error(`no eclipse at ${String(jdTT)}`);
  return found;
}

/** 14 March 2025, total. */
const LUNAR = nearest(lunarCentury as unknown as LunarEclipse[], 2_460_748.79);
/** 8 April 2024, total. */
const SOLAR = nearest(solarCentury as unknown as SolarEclipse[], 2_460_409.26);
const DALLAS = { point: { latitude: 32.7767, longitude: -96.797 }, name: 'Dallas' };
const SYDNEY = { point: { latitude: -33.8688, longitude: 151.2093 }, name: null };
const DEBATED = (famous.eclipses as unknown as FamousEclipse[]).find(
  (each) => each.debateNote !== undefined,
);

const text = (root: HTMLElement): string => root.textContent;

describe('the eclipse card', () => {
  it('Given no eclipse, Then it is hidden and empty', () => {
    const card = createEclipseCard();
    card.render(undefined, 0, null);
    expect(card.root.hidden).toBe(true);
    expect(card.root.childElementCount).toBe(0);
  });

  it('Given a lunar eclipse, Then it says when and where the Moon was overhead, the phase now, the Moon in the shadow, and offers it from the Moon (#1466)', () => {
    const fromTheMoon = document.createElement('button');
    fromTheMoon.className = 'eclipse-from-moon';
    const card = createEclipseCard(undefined, fromTheMoon);
    card.render(LUNAR, 2, null, undefined, 0);
    expect(card.root.hidden).toBe(false);
    expect(text(card.root)).toContain('Greatest eclipse');
    expect(text(card.root)).toContain('totality');
    expect(card.root.querySelector('.moon-view')).not.toBeNull();
    expect(card.root.querySelector('.eclipse-from-moon')).toBe(fromTheMoon);
    expect(card.root.querySelector('.eclipse-hint')).not.toBeNull();
    card.render(LUNAR, 2, null, undefined, 600);
    expect(text(card.root)).toContain('Not now');
  });

  it('Given a lunar eclipse and a place, Then it says whether the Moon was up there', () => {
    const card = createEclipseCard();
    card.render(LUNAR, 2, DALLAS);
    expect(card.root.querySelector('.eclipse-observer')?.textContent).toMatch(/^Dallas \(/);
    expect(card.root.querySelector('.eclipse-elsewhere')).not.toBeNull();
  });

  it('Given a solar eclipse, Then it says where it was greatest and what a place saw; no Moon in shadow, no way to the Moon', () => {
    const fromTheMoon = document.createElement('button');
    const card = createEclipseCard(document.createElement('span'), fromTheMoon);
    card.render(SOLAR, 2, DALLAS);
    expect(text(card.root)).toContain('Gold band: the central path.');
    expect(card.root.querySelector('.eclipse-observer')?.textContent).toContain('a total eclipse');
    expect(card.root.querySelector('.moon-view')).toBeNull();
    expect(card.root.contains(fromTheMoon)).toBe(false);
    card.render(SOLAR, 2, SYDNEY);
    expect(card.root.querySelector('.eclipse-observer')?.textContent).toContain('no eclipse here');
  });

  it('Given a famous eclipse, Then its story leads, its background folded under More', () => {
    if (DEBATED === undefined) throw new Error('no debated eclipse in the list');
    const card = createEclipseCard();
    card.render(LUNAR, 3600, null, DEBATED);
    expect(card.root.querySelector('.famous-card-title')?.textContent).toBe(DEBATED.title);
    expect(card.root.querySelector('.eclipse-more .famous-card-debate')).not.toBeNull();
    expect(text(card.root)).toContain('ΔT is uncertain');
  });

  it('When folded and unfolded, Then it says so, and keeps More as it was left', () => {
    const card = createEclipseCard();
    card.render(LUNAR, 2, null);
    const fold = card.root.querySelector<HTMLButtonElement>('.eclipse-fold');
    fold?.click();
    expect(card.root.dataset['folded']).toBe('false');
    expect(fold?.getAttribute('aria-expanded')).toBe('true');
    const more = card.root.querySelector('details');
    if (more !== null) more.open = true;
    card.render(LUNAR, 2, null, undefined, 1);
    expect(card.root.querySelector('details')?.open).toBe(true);
    fold?.click();
    expect(fold?.getAttribute('aria-label')).toBe('Unfold the eclipse card');
  });

  it('Given an eclipse of each kind, any place, and ΔT known or not, Then each says something for each', () => {
    const card = createEclipseCard();
    const places = [DALLAS, SYDNEY, { point: { latitude: 0, longitude: 0 }, name: null }];
    const solar = solarCentury as unknown as SolarEclipse[];
    const lunar = lunarCentury as unknown as LunarEclipse[];
    // One eclipse of each kind, solar and lunar, from each place, ΔT known (2 s, as today) or
    // not (6 hours, as in deep antiquity).
    const ofEachKind = <T extends { readonly kind: string }>(records: readonly T[]): T[] =>
      [...new Set(records.map(({ kind }) => kind))].flatMap((kind) =>
        records.filter((record) => record.kind === kind).slice(0, 1),
      );
    const seen = [...ofEachKind(solar), ...ofEachKind(lunar)].flatMap((eclipse) =>
      places.map((place) => [eclipse, place] as const),
    );
    for (const [eclipse, observer] of seen) {
      for (const uncertainty of [2, 21_600]) {
        card.render(eclipse, uncertainty, observer);
        expect(card.root.querySelector('.eclipse-observer')?.textContent).toMatch(/: \S/);
      }
    }
    for (const each of famous.eclipses as unknown as FamousEclipse[]) {
      card.render(LUNAR, 2, null, each);
      expect(card.root.querySelector('.eclipse-record')?.getAttribute('href')).toBe(
        './eclipses/' + each.id + '/',
      );
      expect(card.root.querySelector('.famous-card-confidence')?.textContent).toMatch(/\.$/);
    }
  });

  it('On a touch screen, Then it says tap', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query.includes('coarse') }) as MediaQueryList,
    );
    const card = createEclipseCard();
    card.render(LUNAR, 2, null);
    expect(card.root.querySelector('.eclipse-hint')?.textContent).toMatch(/^Tap /);
    vi.restoreAllMocks();
  });
});
