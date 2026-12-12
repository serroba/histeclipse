import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/feathers.json';
import { placeAtAge as placeThen, type StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { FEATHER_FINDS } from './finds';
import { featherPassages } from './passages';

const DATA = sites as StoryFinds;
const passages = featherPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the feathered animals as passages for search (#1575)', () => {
  it('are the story, then one for each find, in the story’s order', () => {
    expect(passages[0]?.id).toBe('story:feathers');
    expect(passages[0]?.kind).toBe('story');
    expect(passages.slice(1).map((passage) => passage.id)).toEqual(
      FEATHER_FINDS.map((find) => `feather:${find.id}`),
    );
    expect(passages.slice(1).every((passage) => passage.kind === 'find')).toBe(true);
  });

  it('open the story where the Jurassic finds were, the layer on', () => {
    expect(passages[0]?.title).toBe(
      'Feathered animals: how feathers evolved, from the first filaments to early birds',
    );
    expect(passages[0]?.anchors).toEqual([
      expect.objectContaining({ view: 'layers=feathers&ma=160&scale=all&cam=42,120,2.2' }),
    ]);
    expect(passages[0]?.text).toContain('Prum’s stages of feather growth');
    expect(passages[0]?.text).toContain('Still open:');
  });

  it('tell each find’s taxon, branch, when and feathers, in its card’s words', () => {
    const confuciusornis = byId('feather:confuciusornis');
    expect(confuciusornis?.title).toBe('Confuciusornis sanctus: a feathered find');
    expect(confuciusornis?.text).toContain('Confuciusornis sanctus, Confuciusornithidae.');
    expect(confuciusornis?.text).toContain('Asymmetric vanes (stage V).');
    expect(confuciusornis?.text).toContain('a thin outer vane and a much wider inner vane');
  });

  it('open each find at its age, the globe where the plates had it, its card picked', () => {
    const confuciusornis = byId('feather:confuciusornis');
    const [anchor] = confuciusornis?.anchors ?? [];
    expect(anchor?.pick).toBe('feather:confuciusornis');
    expect(anchor?.label).toBe('Sihetun, Beipiao, Liaoning, China, 124 million years ago');
    expect(anchor?.view).toMatch(
      /^layers=feathers&ma=124&scale=all&cam=4\d\.\d{4},12\d\.\d{4},2\.20$/,
    );
    expect(anchor?.at?.[0]).toBeCloseTo(43.15, 1);
  });

  it('open the amber at its moment with no camera: the plates have no place for it', () => {
    const amber = DATA.sites.find((site) => site.id === 'amber-wings');
    expect(amber && placeThen(DATA, amber)).toBeNull();
    expect(byId('feather:amber-wings')?.anchors).toEqual([
      expect.objectContaining({
        view: 'layers=feathers&ma=98.8&scale=all',
        pick: 'feather:amber-wings',
      }),
    ]);
    expect(byId('feather:amber-wings')?.anchors[0]?.at).toBeUndefined();
  });

  it('rest on registered sources', () => {
    for (const passage of passages) {
      expect(passage.sources.length).toBeGreaterThan(0);
      for (const id of passage.sources) expect(SOURCES).toHaveProperty(id);
    }
    expect(passages[0]?.sources).toEqual(expect.arrayContaining(['prum1999', 'xuBarrett2025']));
  });
});
