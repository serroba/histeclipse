import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/trees.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { TREE_FINDS } from './finds';
import { treePassages } from './passages';

const DATA = sites as StoryFinds;
const passages = treePassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the trees as passages for search (#1602)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:trees');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      TREE_FINDS.map((find) => `tree:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Wuda’s forest, the layer on, and say the tree form arose many times', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=trees&ma=298&scale=all&cam=21,82,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('not a solitary evolutionary innovation');
    expect(passages[0]?.text).toContain('Cladoxylopsids');
  });

  it('tell each find’s name, trees, when and what, and open it at its moment and place', () => {
    const wuda = byId('tree:wuda');
    expect(wuda?.title).toBe('Wuda, a forest buried in ash: a tree find');
    expect(wuda?.text).toContain('298.34');
    expect(wuda?.anchors[0]).toMatchObject({
      pick: 'tree:wuda',
      view: expect.stringMatching(/^layers=trees&ma=298.3&scale=all&cam=/) as unknown,
    });
  });

  it('open the living Wollemi pine at today', () => {
    expect(byId('tree:wollemi')?.anchors[0]?.view).toMatch(/^layers=trees&ma=0&scale=all&cam=/);
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'wuda'),
    };
    const ids = treePassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('tree:wuda');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
