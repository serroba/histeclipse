import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-life.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { LIFE_FINDS } from './finds';
import { lifePassages } from './passages';

const DATA = sites as StoryFinds;
const passages = lifePassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('First life as passages for search (#1765)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:firstLife');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      LIFE_FINDS.map((find) => `firstlife:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Strelley Pool on all of Earth’s history, and name the kinds of evidence', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({
        view: 'layers=firstLife&ma=3430&scale=eons&cam=-21.15,118.99,2.4',
      }),
    ]);
    expect(passages[0]?.text).toContain('carbon chemistry, mats and mounds');
  });

  it('open each find at its moment on the eons’ span, at its place today, saying how it stands', () => {
    expect(byId('firstlife:jack-hills-zircon-graphite')?.anchors[0]).toMatchObject({
      pick: 'firstlife:jack-hills-zircon-graphite',
      view: expect.stringMatching(
        /^layers=firstLife&ma=4100&scale=eons&cam=-26\.0500,117\.2400,/,
      ) as unknown,
    });
    expect(byId('firstlife:roy-hill-biomarkers')?.text).toContain('Withdrawn by its own authors');
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'saglek-graphite'),
    };
    const ids = lifePassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('firstlife:saglek-graphite');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
