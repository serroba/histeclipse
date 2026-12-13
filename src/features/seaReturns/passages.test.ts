import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { SEA_FINDS } from './finds';
import { seaPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = seaPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('Back to the water as passages for search (#1753)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:seaReturns');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      SEA_FINDS.map((find) => `seareturn:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Maiacetus’s shore, the layer on, and name the stages', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=seaReturns&ma=47.5&scale=all&cam=10,65,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('legs, lived on land, legs, and swam with them');
    expect(passages[0]?.text).toContain('More than 30 lineages of tetrapods');
  });

  it('tell each find’s name, animal, stage, when and what, and open it at its moment and place', () => {
    const maiacetus = byId('seareturn:maiacetus');
    expect(maiacetus?.title).toBe(
      'Maiacetus, the mother whale and her foetus: a find of the animals that went back to the sea',
    );
    expect(maiacetus?.text).toContain('Legs, and swam with them.');
    expect(maiacetus?.text).toContain('47.5 Ma');
    expect(byId('seareturn:fucaia')?.text).toContain('Fully at sea, inferred.');
    expect(maiacetus?.anchors[0]).toMatchObject({
      pick: 'seareturn:maiacetus',
      view: expect.stringMatching(/^layers=seaReturns&ma=47.5&scale=all&cam=/) as unknown,
    });
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'maiacetus'),
    };
    const ids = seaPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('seareturn:maiacetus');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
