import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { GRASS_FINDS } from './finds';
import { grassPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = grassPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the grasslands as passages for search (#1781)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:grasslands');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      GRASS_FINDS.map((find) => `grass:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story over Nebraska on the whole span, the layer on, and name the key', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({
        view: 'layers=grasslands&ma=23.5&scale=all&cam=43.6,-97.1,2.4',
      }),
    ]);
    expect(passages[0]?.text).toContain('fossil soils');
    expect(passages[0]?.text).toContain('Grasslands came in two waves.');
  });

  it('open each find at its moment, its card picked, its evidence said', () => {
    expect(byId('grass:pikermi-c4-phytoliths')?.anchors[0]).toMatchObject({
      pick: 'grass:pikermi-c4-phytoliths',
      view: expect.stringMatching(/^layers=grasslands&ma=7\.24&scale=all&cam=/) as unknown,
    });
    expect(byId('grass:john-day-bunch-to-sod-grassland')?.text).toContain(
      'Evidence: Fossil soils:',
    );
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'optima-horses-eat-c4'),
    };
    const ids = grassPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('grass:optima-horses-eat-c4');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
