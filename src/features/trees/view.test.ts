import { describe, expect, it } from 'vitest';

import { withFigure } from '../findFigures';
import sites from '../../../public/data/trees.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { TREE_FIGURES } from './figures';
import { TREE_FINDS, type TreeId } from './finds';
import { branchName, findCard, findClass, treeMarks, treesOn, treesText } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'trees', true), ma: 298 };

const find = (id: string) => {
  const found = TREE_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the trees’ view (#1602)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(treesOn(on)).toBe(true);
    expect(treesOn({ ...on, layers: off.layers })).toBe(false);
    expect(treesOn({ ...on, ma: null })).toBe(false);
    expect(treesOn({ ...on, deepScale: 'eons' })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them: Wuda at 298 Ma, in the tropics', () => {
    const marks = treeMarks(DATA, 298);
    const wuda = marks.find((mark) => mark.find.id === 'wuda');
    expect(wuda?.point.latitude).toBeGreaterThan(18);
    expect(wuda?.point.latitude).toBeLessThan(25);
    expect(treeMarks(DATA, 120)).toEqual([]);
  });

  it('marks the living Wollemi pine at today, and not long before', () => {
    expect(treeMarks(DATA, 0).map((mark) => mark.find.id)).toEqual(['wollemi']);
    expect(treeMarks(DATA, 20).map((mark) => mark.find.id)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(treesText(treeMarks(DATA, 0))).toBe('The Wollemi pine');
    expect(treesText([])).toBe('No tree find near this moment.');
    expect(treesText(treeMarks(DATA, 255))).toMatch(/^\d+ tree finds$/);
  });

  it('colours each find by its branch', () => {
    expect(findClass(find('wuda'))).toBe('is-branch-many');
    expect(findClass(find('hangman'))).toBe('is-branch-cladoxylopsids');
    expect(branchName('lycopsids')).toBe('Scale trees (lycopsids)');
    expect(branchName('many')).toBe('Many branches');
  });

  it('opens a find’s card: its trees, branch, what it keeps, age, what, size, argued and place, with its papers', () => {
    const card = findCard(DATA, 'wuda');
    expect(card?.title).toBe('Wuda, a forest buried in ash');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Trees',
      'Branch',
      'Kept',
      'When',
      'What',
      'Size',
      'Argued',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('298.34');
    expect(card?.facts.find(([label]) => label === 'Branch')?.[1]).toBe('Many branches');
    expect(card?.facts.find(([label]) => label === 'Kept')?.[1]).toBe('A forest in place');
    expect(card?.links).toContainEqual({
      label: 'Wang et al. 2012',
      href: 'https://doi.org/10.1073/pnas.1115076109',
    });
  });

  it('gives a place from elsewhere its note: the Wollemi pine’s withheld', () => {
    const card = findCard(DATA, 'wollemi');
    expect(card?.facts.find(([label]) => label === 'Place')?.[1]).toContain(
      'withheld for conservation reasons',
    );
    expect(card?.facts.map(([label]) => label)).not.toContain('Argued');
  });

  it('leaves out the rows a find has nothing for: the Cairo roots have no size, the Collinson Ridge trees nothing argued', () => {
    const cairo = findCard(DATA, 'cairo')?.facts.map(([label]) => label);
    expect(cairo).not.toContain('Size');
    expect(cairo).toContain('Argued');
    const collinson = findCard(DATA, 'collinson-ridge')?.facts.map(([label]) => label);
    expect(collinson).toEqual(['Trees', 'Branch', 'Kept', 'When', 'What', 'Place']);
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'hangman', 390)).not.toBeNull();
    expect(findCard(DATA, 'hangman', 300)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on the trees’ cards (#1688)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: TreeId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, TREE_FIGURES[id], '/');
  };

  it('shows a Commons photo, a crop from an open paper, or links a closed paper’s figure', () => {
    const wollemi = pictured('wollemi');
    expect(wollemi?.image?.src).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    const log = pictured('ferron-log');
    expect(log?.image?.src).toMatch(/pictures\/finds\/trees\/ferron-log\.webp$/);
    expect(log?.image?.credit).toMatch(/^Fig\. 2A, .+ 2018, CC BY-NC 4\.0; cropped$/);
    const wuda = pictured('wuda');
    expect(wuda?.image).toBeUndefined();
    expect(wuda?.links[0]?.label).toMatch(/^Fig\. 4 in .+ 2012$/);
  });
});
