import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { ANIMAL_FINDS } from './finds';
import { animalPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = animalPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('First animals as passages for search (#1757)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:firstAnimals');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      ANIMAL_FINDS.map((find) => `firstanimal:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Nilpena on all of Earth’s history, the layer on, and name the body plans', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=firstAnimals&ma=554.5&scale=eons&cam=4,113,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('fronds and other fixed forms, quilted or segmented');
  });

  it('open each find at its moment, on the eons’ span before the maps and the plates’ after', () => {
    expect(byId('firstanimal:weng-an-embryos')?.anchors[0]).toMatchObject({
      pick: 'firstanimal:weng-an-embryos',
      view: expect.stringMatching(/^layers=firstAnimals&ma=609&scale=eons&cam=/) as unknown,
    });
    expect(byId('firstanimal:burgess-opabinia')?.anchors[0]?.view).toMatch(
      /^layers=firstAnimals&ma=507.5&scale=all&cam=/,
    );
    expect(byId('firstanimal:saccorhytus-kuanchuanpu')?.text).toContain(
      'Bilaterians that moved, possibly.',
    );
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'kimberella'),
    };
    const ids = animalPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('firstanimal:kimberella');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
