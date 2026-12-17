// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/reefs.json';
import { citedIds, plainText } from '../../sources/cite';
import { BUILDERS } from './builders';
import { CRISES, NO_CRISIS } from './crises';
import { DISPUTES } from './disputes';
import { createReefFigure } from './figure';
import { REEF_FINDS } from './finds';
import { SHOWN, UNREAD } from './notes';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createReefFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="reef-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“Who built the reefs”, the reef builders’ figure (#1770)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 262, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('Who built the reefs');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the builder groups by their colours, an argued reef, a crisis and an extinction with none', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="reef-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...BUILDERS.map((group) => group.name),
      'Who built it, or whether it was a reef, argued',
      'A reef crisis',
      'An extinction with no reef crisis',
    ]);
    expect(slot.querySelector('.finds-key .reef-dot.is-builders-scleractinians')).not.toBeNull();
  });

  it('gives every find a dot on its builders’ row, a button that opens its card', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 262, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      REEF_FINDS.map((find) => find.id).sort(),
    );
    const capitan = dots.find((dot) => dot.dataset['find'] === 'capitan-reef');
    expect(capitan?.classList.contains('is-builders-others')).toBe(true);
    expect(capitan?.classList.contains('is-disputed')).toBe(true);
    capitan?.click();
    expect(pick).toHaveBeenCalledWith('capitan-reef');
    const label = slot.querySelector('svg[role="img"]')?.getAttribute('aria-label') ?? '';
    expect(label).toContain('Bands mark five reef crises: Late Devonian');
    expect(label).toContain('The Capitan Reef, Guadalupe Mountains, 262.07');
    const rows = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(rows).toEqual(BUILDERS.map((group) => group.name));
  });

  it('draws the five crises as bands, labelled, and the two extinctions with no reef crisis as lines', () => {
    const { slot } = made();
    expect(
      [...slot.querySelectorAll('[data-crisis]')].map((band) => band.getAttribute('data-crisis')),
    ).toEqual(CRISES.map((crisis) => crisis.id));
    expect(
      [...slot.querySelectorAll('.reef-crisis-label')].map((text) => text.textContent),
    ).toEqual(CRISES.map((crisis) => crisis.short));
    expect(slot.querySelectorAll('.reef-crises .reef-no-crisis')).toHaveLength(NO_CRISIS.length);
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 262, ages: AGES });
    const at262 = cursor()?.getAttribute('x1');
    figure.update({ ma: 60, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at262));
  });

  it('says what each builder group is and what each crisis was, names leading, papers linked, each told extinction a link', () => {
    const { slot } = made();
    const listed = [...slot.querySelectorAll('[data-testid="reef-builders"] li')];
    expect(listed).toHaveLength(BUILDERS.length);
    listed.forEach((item, index) => {
      const group = BUILDERS[index];
      expect(item.querySelector('strong')?.textContent).toBe(group?.name);
      expect(item.textContent).toContain(plainText(group?.defined.text ?? ''));
      expect(item.querySelectorAll('a')).toHaveLength(
        (group?.defined.sources.length ?? -1) + citedIds(group?.defined.text ?? '').length,
      );
    });
    const crises = [...slot.querySelectorAll('[data-testid="reef-crises"] li')];
    expect(crises).toHaveLength(CRISES.length + NO_CRISIS.length);
    const links = [...slot.querySelectorAll<HTMLAnchorElement>('a.reef-extinction-link')];
    expect(links.map((link) => link.dataset['extinction'])).toEqual(
      CRISES.flatMap((crisis) => (crisis.extinction === undefined ? [] : [crisis.extinction.id])),
    );
    expect(links[0]?.getAttribute('href')).toBe('?layers=reefs,extinctions&ma=372.2&scale=all');
    expect(slot.querySelectorAll('[data-testid="reef-shown"] li')).toHaveLength(SHOWN.length);
  });

  it('folds the disputes, then what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
  });
});
