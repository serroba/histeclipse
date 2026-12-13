import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DINOSAUR_FINDS } from './finds';
import { dinosaurPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = dinosaurPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the dinosaurs as passages for search (#1767)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:dinosaurs');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      DINOSAUR_FINDS.map((find) => `dinosaur:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Ischigualasto on the whole span, the layer on, and name the lineages', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=dinosaurs&ma=230&scale=all&cam=-45,-35,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('early dinosaurs and close kin, sauropodomorphs');
  });

  it('open each find at its moment, its card picked, its lineage said', () => {
    expect(byId('dinosaur:triceratops-hell-creek')?.anchors[0]).toMatchObject({
      pick: 'dinosaur:triceratops-hell-creek',
      view: expect.stringMatching(/^layers=dinosaurs&ma=69\.1&scale=all&cam=/) as unknown,
    });
    expect(byId('dinosaur:nyasasaurus')?.text).toContain(
      'Lineage: Early dinosaurs and close kin; its place on the tree is argued.',
    );
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'eoraptor'),
    };
    const ids = dinosaurPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('dinosaur:eoraptor');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
