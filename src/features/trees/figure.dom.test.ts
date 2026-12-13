// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/trees.json';
import { citedIds, plainText } from '../../sources/cite';
import { ABOUT_BRANCHES, BRANCHES, UNREAD } from './branches';
import { TREE_FINDS } from './finds';
import { createTreeFigure } from './figure';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createTreeFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="tree-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“The branches of the tree family”, the trees’ figure (#1602)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 298, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('The branches of the tree family');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the branches with finds by their colours, and the dashed bracket of a place argued', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="tree-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      'Scale trees (lycopsids)',
      'Cladoxylopsids',
      'Archaeopteris and its kin (progymnosperms)',
      'Seed ferns',
      'Glossopterids',
      'Conifers',
      'Ginkgos',
      'Flowering trees',
      'Many branches',
      'Place in the family argued',
    ]);
    expect(slot.querySelector('.finds-key .tree-dot.is-branch-conifers')).not.toBeNull();
    // Every branch a find is on has its colour in the key.
    const keyed = new Set(entries.map((entry) => entry.getAttribute('data-branch')));
    for (const find of TREE_FINDS) expect(keyed.has(find.branch), find.id).toBe(true);
  });

  it('gives every find a dot, a button that opens its card, coloured by its branch', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 298, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      TREE_FINDS.map((find) => find.id).sort(),
    );
    const wuda = dots.find((dot) => dot.dataset['find'] === 'wuda');
    expect(wuda?.classList.contains('is-branch-many')).toBe(true);
    expect(wuda?.getAttribute('aria-label')).toBe(
      'Wuda, a forest buried in ash, 298.3 million years ago: details',
    );
    wuda?.click();
    expect(pick).toHaveBeenCalledWith('wuda');
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('Conifers: ');
    expect(drawing?.getAttribute('aria-label')).toContain('The Wollemi pine, 0');
  });

  it('nests the branches, the rows without finds kept, the cladoxylopsids’ bracket dashed, and notes the tree simplified', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names[0]).toBe('Lycophytes');
    expect(names.at(-1)).toBe('Many branches');
    for (const name of ['Horsetail trees (calamites)', 'Tree ferns', 'Cordaites']) {
      expect(names).toContain(name);
    }
    expect(
      slot.querySelector('.finds-bracket.is-argued[data-argued="cladoxylopsids"]'),
    ).not.toBeNull();
    expect(slot.querySelectorAll('.finds-outline .finds-bracket.is-argued')).toHaveLength(1);
    expect(slot.querySelector('.finds-tree-note')?.textContent).toBe(
      'A simplified tree: branches as the finds’ papers and the plant family tree place them; the cladoxylopsids’ place is argued.',
    );
  });

  it('spans each branch’s finds with a faint bar, from its earliest to its latest, once the ages are in', () => {
    const { slot, figure } = made();
    expect(slot.querySelectorAll('[data-span]')).toHaveLength(0);
    figure.update({ ma: 298, ages: AGES });
    const spans = [...slot.querySelectorAll('[data-span]')].map((bar) =>
      bar.getAttribute('data-span'),
    );
    expect(spans).toEqual([
      'lycopsids',
      'cladoxylopsids',
      'progymnosperms',
      'seed-ferns',
      'glossopterids',
      'conifers',
      'ginkgos',
      'flowering',
      'many',
    ]);
    const conifers = slot.querySelector('[data-span="conifers"]');
    expect(Number(conifers?.getAttribute('width'))).toBeGreaterThan(200);
    expect(conifers?.classList.contains('is-branch-conifers')).toBe(true);
  });

  it('moves the cursor with the moment, to today', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 390, ages: AGES });
    const at390 = cursor()?.getAttribute('x1');
    figure.update({ ma: 0, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at390));
    expect(cursor()?.getAttribute('display')).toBeNull();
    figure.update({ ma: 450, ages: AGES });
    expect(cursor()?.getAttribute('display')).toBe('none');
  });

  it('says how each branch had trees, its name leading and its papers linked; then what the branches show', () => {
    const { slot } = made();
    const branches = [...slot.querySelectorAll('[data-testid="tree-branches"] li')];
    expect(branches).toHaveLength(BRANCHES.length);
    branches.forEach((item, index) => {
      const branch = BRANCHES[index];
      expect(item.querySelector('strong')?.textContent).toBe(branch?.name);
      const said = branch?.how.text ?? '';
      expect(item.textContent).toContain(plainText(said));
      expect(item.querySelectorAll('a')).toHaveLength(
        (branch?.how.sources.length ?? -1) + citedIds(said).length,
      );
    });
    const about = [...slot.querySelectorAll('[data-testid="tree-about"] li')];
    expect(about).toHaveLength(ABOUT_BRANCHES.length);
    about.forEach((item, index) => {
      expect(item.textContent).toContain(plainText(ABOUT_BRANCHES[index]?.text ?? ''));
    });
  });

  it('folds what could not be checked, last, with no papers of its own', () => {
    const { slot } = made();
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.querySelector('summary')?.textContent).toBe('What could not be checked');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    // It has no papers of its own: only the studies it names link, each to its DOI (#1625).
    expect(unread?.querySelector('.finds-cites')).toBeNull();
    expect(unread?.querySelectorAll('a').length).toBeGreaterThan(0);
    for (const link of unread?.querySelectorAll('a') ?? []) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/doi\.org\//);
    }
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
    for (const link of slot.querySelectorAll('.finds-claims a')) {
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
  });
});
