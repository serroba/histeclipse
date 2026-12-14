import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/reefs.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { REEF_FINDS } from './finds';
import { reefPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = reefPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the reef builders as passages for search (#1770)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:reefs');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      REEF_FINDS.map((find) => `reef:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at the Capitan on the whole span, the layer on, and name the builders and the crises', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=reefs&ma=262&scale=all&cam=4.4,-33.2,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('microbes, sponges, palaeozoic corals');
    expect(passages[0]?.text).toContain('The reef crises: Late Devonian');
  });

  it('open each find at its moment, its card picked, its builders said', () => {
    expect(byId('reef:capitan-reef')?.anchors[0]).toMatchObject({
      pick: 'reef:capitan-reef',
      view: expect.stringMatching(/^layers=reefs&ma=262\.07&scale=all&cam=/) as unknown,
    });
    expect(byId('reef:capitan-reef')?.text).toContain('Disputed:');
    expect(byId('reef:bianping-coral-reef')?.text).toContain('Builders: Palaeozoic corals.');
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'capitan-reef'),
    };
    const ids = reefPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('reef:capitan-reef');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
