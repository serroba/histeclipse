import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/apes.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { APE_FINDS } from './finds';
import { apePassages } from './passages';

const DATA = sites as StoryFinds;
const passages = apePassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the apes before Homo as passages for search (#1786)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:apes');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      APE_FINDS.map((find) => `ape:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story over Laetoli on the whole span, the camera as latitude, longitude, zoom', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=apes&ma=3.66&scale=all&cam=-3.3,35.2,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('upright with climbing');
  });

  it('open each find at its moment, its card picked, how it walked said', () => {
    expect(byId('ape:lucy-hadar')?.anchors[0]).toMatchObject({
      pick: 'ape:lucy-hadar',
      view: expect.stringMatching(/^layers=apes&ma=3\.18&scale=all&cam=/) as unknown,
    });
    expect(byId('ape:laetoli-a')?.text).toContain('Walked: Argued, both readings shown');
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'sts-14'),
    };
    const ids = apePassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('ape:sts-14');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
