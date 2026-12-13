// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/flowers.json';
import { citedIds, plainText } from '../../sources/cite';
import { BEGINNINGS, FLOWER_FINDS } from './finds';
import { createFlowerFigure } from './figure';
import { STORY_NOTES } from './notes';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createFlowerFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="flower-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“How flowers arose”, the flowers’ figure (#1599)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 123, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('How flowers arose');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the six kinds, drawn in the marks’ colours, and the hatched dot of a claim argued', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="flower-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      'Pollen',
      'Flowers',
      'Fruits and seeds',
      'Whole plants',
      'Leaves, wood and grass',
      'Insects carrying pollen',
      'Argued to be a flowering plant',
    ]);
    expect(slot.querySelectorAll('.finds-key svg.flower-ink')).toHaveLength(6);
    expect(slot.querySelector('.finds-key .flower-dot.is-argued')).not.toBeNull();
  });

  it('gives every find a dot, a button that opens its card, coloured by its kind', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 123, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      FLOWER_FINDS.map((find) => find.id).sort(),
    );
    const pollen = dots.find((dot) => dot.dataset['find'] === 'tricolpate-portugal');
    expect(pollen?.classList.contains('is-kind-pollen')).toBe(true);
    expect(pollen?.getAttribute('aria-label')).toBe(
      'The oldest well-dated eudicot pollen, 123 million years ago: details',
    );
    const claim = dots.find((dot) => dot.dataset['find'] === 'nanjinganthus');
    expect(claim?.classList.contains('is-argued')).toBe(true);
    pollen?.click();
    expect(pick).toHaveBeenCalledWith('tricolpate-portugal');
    slot.querySelector<HTMLElement>('.finds-tree-dots')?.click();
    expect(pick).toHaveBeenCalledTimes(1);
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('Eudicots: ');
  });

  it('keeps the magnoliids’ row, with no find, and notes what is unresolved', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names).toContain('Magnoliids');
    expect(names[0]).toBe('Claimed Jurassic flowers (argued)');
    expect(slot.querySelector('.finds-tree-note')?.textContent).toBe(
      'A simplified tree: branches as the finds’ papers place them; how magnoliids, monocots and eudicots relate is still unresolved.',
    );
  });

  it('moves the cursor with the moment, and hides it past the axis', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 170, ages: AGES });
    const at170 = cursor()?.getAttribute('x1');
    figure.update({ ma: 123, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at170));
    expect(cursor()?.getAttribute('display')).toBeNull();
    figure.update({ ma: 30, ages: AGES });
    expect(cursor()?.getAttribute('display')).toBe('none');
  });

  it('draws when flowering plants began both ways, alike, and says each claim with its papers', () => {
    const { slot } = made();
    const clocks = slot.querySelector('[data-beginning="clocks"]');
    expect(clocks?.getAttribute('data-rows')?.split(' ')[0]).toBe('living');
    expect(slot.querySelector('[data-beginning="pollen"]')).not.toBeNull();
    const labels = [...slot.querySelectorAll('.flower-beginning-label')].map((t) => t.textContent);
    expect(labels).toEqual([
      'Molecular clocks: 256–149 Ma?',
      'First accepted pollen, Early Cretaceous',
    ]);
    const claims = [...slot.querySelectorAll('[data-testid="flower-beginnings"] li')];
    expect(claims).toHaveLength(BEGINNINGS.length);
    claims.forEach((claim, index) => {
      const said = BEGINNINGS[index]?.text ?? '';
      expect(claim.textContent).toContain(plainText(said));
      expect(claim.querySelectorAll('a')).toHaveLength(
        (BEGINNINGS[index]?.sources.length ?? -1) + citedIds(said).length,
      );
    });
  });

  it('folds each of the story’s notes, its papers linked, the unread note with none of its own, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')];
    expect(notes.map((note) => note.querySelector('summary')?.textContent)).toEqual(
      STORY_NOTES.map((note) => note.title),
    );
    const unread = slot.querySelector('details[data-note="unread"]');
    // It has no papers of its own: only the studies it names link, each to its DOI (#1625).
    expect(unread?.querySelector('.finds-cites')).toBeNull();
    expect(unread?.querySelectorAll('a').length).toBeGreaterThan(0);
    for (const link of unread?.querySelectorAll('a') ?? []) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/doi\.org\//);
    }
    for (const link of slot.querySelectorAll('.finds-notes a')) {
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
    expect(slot.querySelector('.finds-figure-body')?.getAttribute('tabindex')).toBe('0');
  });
});
