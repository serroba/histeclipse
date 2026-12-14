import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/horses.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { HORSE_FINDS } from './finds';
import { horsePassages } from './passages';

const DATA = sites as StoryFinds;
const passages = horsePassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the horses as passages for search (#1772)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:horses');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      HORSE_FINDS.map((find) => `horse:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Messel on the whole span, the layer on, and name the key', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=horses&ma=47.64&scale=all&cam=4.8,47.2,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('1. four front toes, low-crowned');
    expect(passages[0]?.text).toContain('A bush, not a ladder.');
  });

  it('open each find at its moment, its card picked, its stage said', () => {
    expect(byId('horse:eurohippus-messel-fetus')?.anchors[0]).toMatchObject({
      pick: 'horse:eurohippus-messel-fetus',
      view: expect.stringMatching(/^layers=horses&ma=47\.64&scale=all&cam=/) as unknown,
    });
    expect(byId('horse:botai-przewalski-horses')?.text).toContain(
      'Toes and teeth: 5. Domestic; its stage is argued.',
    );
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'ashfall-fossil-beds'),
    };
    const ids = horsePassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('horse:ashfall-fossil-beds');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
