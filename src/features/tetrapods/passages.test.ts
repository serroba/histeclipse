import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { TETRAPOD_FINDS } from './finds';
import { tetrapodPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = tetrapodPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the four-limbed animals as passages for search (#1728)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:tetrapods');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      TETRAPOD_FINDS.map((find) => `tetrapod:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Tiktaalik’s streams, the layer on, and name the limbs’ stages', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=tetrapods&ma=381&scale=all&cam=-3,-17,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('lobe fin, fin with wrist-like bones');
    expect(passages[0]?.text).toContain('14 million years younger than the Zachełmie tracks');
  });

  it('tell each find’s name, animal, limbs, when and what, and open it at its moment and place', () => {
    const tiktaalik = byId('tetrapod:tiktaalik');
    expect(tiktaalik?.title).toBe('Tiktaalik: a four-limbed animals’ find');
    expect(tiktaalik?.text).toContain('Fin with wrist-like bones.');
    expect(tiktaalik?.text).toContain('early Frasnian');
    expect(tiktaalik?.anchors[0]).toMatchObject({
      pick: 'tetrapod:tiktaalik',
      view: expect.stringMatching(/^layers=tetrapods&ma=380.6&scale=all&cam=/) as unknown,
    });
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'tiktaalik'),
    };
    const ids = tetrapodPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('tetrapod:tiktaalik');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
