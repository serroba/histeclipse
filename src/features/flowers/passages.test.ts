import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flowers.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { FLOWER_FINDS } from './finds';
import { flowerPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = flowerPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the flowers as passages for search (#1599)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:flowers');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      FLOWER_FINDS.map((find) => `flower:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story where the Jurassic claims were, the layer on, and say how flowering plants began', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=flowers&ma=170&scale=all&cam=43,124,2.2' }),
    ]);
    expect(passages[0]?.text).toContain('abominable mystery');
    expect(passages[0]?.text).toContain('256–149 Ma');
  });

  it('tell each find’s name, placing, when and what, and open it at its moment and place', () => {
    const pollen = byId('flower:tricolpate-portugal');
    expect(pollen?.title).toBe('The oldest well-dated eudicot pollen: a flowering-plant find');
    expect(pollen?.text).toContain('122.97 Ma');
    expect(pollen?.anchors[0]).toMatchObject({
      pick: 'flower:tricolpate-portugal',
      view: expect.stringMatching(/^layers=flowers&ma=123&scale=all&cam=/) as unknown,
    });
  });

  it('open an amber find at its moment, with no place: the plates have none for it', () => {
    const amber = byId('flower:angimordella');
    expect(amber?.anchors[0]?.at).toBeUndefined();
    expect(amber?.anchors[0]?.view).toBe('layers=flowers&ma=98.8&scale=all');
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
