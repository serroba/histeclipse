import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { SYNAPSID_FINDS } from './finds';
import { synapsidPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = synapsidPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('The road to mammals as passages for search (#1759)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:synapsids');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      SYNAPSID_FINDS.map((find) => `synapsid:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Morganucodon’s fissures on the whole span, the layer on, and name the stages', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=synapsids&ma=200&scale=all&cam=37,0,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('reptile-like joint, a double joint');
  });

  it('open each find at its moment, its card picked, its stage and how it is known said', () => {
    expect(byId('synapsid:archaeothyris-florensis')?.anchors[0]).toMatchObject({
      pick: 'synapsid:archaeothyris-florensis',
      view: expect.stringMatching(/^layers=synapsids&ma=311&scale=all&cam=/) as unknown,
    });
    expect(byId('synapsid:hadrocodium')?.text).toContain(
      'Jaw and ear: Mammal joint, ear bones still on the jaw, stated.',
    );
    expect(byId('synapsid:teinolophos')?.text).toContain('Jaw and ear: Unknown.');
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'morganucodon'),
    };
    const ids = synapsidPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('synapsid:morganucodon');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
