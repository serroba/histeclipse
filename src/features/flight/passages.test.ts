import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flight.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { FLIGHT_FINDS } from './finds';
import { flightPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = flightPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('Flight, four times as passages for search (#1763)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:flight');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      FLIGHT_FINDS.map((find) => `flight:${find.id}`),
    );
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story at Solnhofen on the whole span, the layer on, and name the wings', () => {
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=flight&ma=150&scale=all&cam=41,19,2.4' }),
    ]);
    expect(passages[0]?.text).toContain('body-wall outgrowth (insects), skin on one long finger');
  });

  it('open each find at its moment, its card picked, its wing said', () => {
    expect(byId('flight:meganeura-monyi')?.anchors[0]).toMatchObject({
      pick: 'flight:meganeura-monyi',
      view: expect.stringMatching(/^layers=flight&ma=300&scale=all&cam=/) as unknown,
    });
    expect(byId('flight:srokalarva-berthei')?.text).toContain(
      'Wing: Body-wall outgrowth (insects), by its lineage only',
    );
  });

  it('leave out a find the places file has no place for', () => {
    const without: StoryFinds = {
      ...DATA,
      sites: DATA.sites.filter((site) => site.id !== 'yi-qi'),
    };
    const ids = flightPassages(without).map((passage) => passage.id);
    expect(ids).not.toContain('flight:yi-qi');
    expect(ids).toHaveLength(passages.length - 1);
  });

  it('cite only sources the registry has', () => {
    for (const passage of passages) {
      for (const id of passage.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });
});
