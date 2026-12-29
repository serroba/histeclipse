import { describe, expect, it } from 'vitest';

import { passagesFile } from '../util/passagesFile';
import { loadPassages, type Passage } from './passages';
import { indexPassages, searchWords, snippet, stem, words } from './wordSearch';

const serve = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));
const { passages } = await loadPassages('passages.json', serve(passagesFile()));
const index = indexPassages(passages);
const first = (query: string) => searchWords(index, query)[0]?.passage.id;

describe('word search', () => {
  it('Given words in their plural, possessive or accented forms, Then they are kept plain', () => {
    expect(stem('Eclipses')).toBe('eclipse');
    expect(stem('stories')).toBe('story');
    expect(stem('Ganymède')).toBe('ganymede');
    expect(stem('Halys')).toBe('haly');
    expect(stem('Ugarit')).toBe('ugarit');
    expect(stem('glass')).toBe('glass');
    expect(stem('Io')).toBe('io');
    expect(words('The Moon’s shadow, and the Sun’s')).toEqual(['moon', 'shadow', 'sun']);
  });

  it('Given a place named in one record, Then that record comes first', () => {
    expect(first('Ugarit')).toBe('eclipse:ugarit-1223-bce');
    expect(first('ugarit tablet')).toBe('eclipse:ugarit-1223-bce');
  });

  it('Given a word still being typed, Then the words it begins are matched', () => {
    expect(first('Ugar')).toBe('eclipse:ugarit-1223-bce');
    // Once a space follows, the word is whole and must match as it stands.
    expect(searchWords(index, 'Ugar ')).toEqual([]);
  });

  it('Given a mission by its name and number, Then it comes first, the number not taken for a year (#712)', () => {
    expect(first('Voyager 2')).toBe('mission:d00574');
    expect(first('Voyager 1')).toBe('mission:d00578');
    expect(first('Apollo 11')).toMatch(/^(mission|landing):/);
    expect(
      searchWords(index, 'Apollo 11').some(({ passage }) => passage.id === 'mission:d00273'),
    ).toBe(true);
  });

  it('Given a moon’s name, Then its own story outranks passages that mention it', () => {
    expect(first('Enceladus')).toBe('moon:enceladus');
    expect(first('ice volcanoes')).toBe('moon:enceladus');
    expect(first('Cassini salty ocean')).toBe('moon:enceladus');
    expect(first('volcanoes Io')).toBe('moon:io');
  });

  it('Given an extinction by its name, its common name, its cause or its evidence, Then that extinction comes first (#1210)', () => {
    expect(first('permian extinction')).toBe('extinction:end-permian-extinction');
    expect(first('great dying')).toBe('extinction:end-permian-extinction');
    expect(first('siberian traps')).toBe('extinction:end-permian-extinction');
    expect(first('dinosaurs extinction')).toBe('extinction:k-pg-extinction');
    expect(first('end-triassic')).toBe('extinction:end-triassic-extinction');
    expect(first('kellwasser')).toBe('extinction:late-devonian-extinction');
    expect(first('ordovician ice age')).toBe('extinction:end-ordovician-extinction');
    expect(first('emeishan')).toBe('extinction:end-guadalupian-extinction');
    expect(first('mass extinction')).toBe('why:extinctions');
  });

  it('Given several words, Then a passage matching all of them outranks one matching one strongly, and a title holding them most (#1210)', () => {
    const made = (id: string, title: string, text: string): Passage => ({
      id: `story:${id}`,
      kind: 'why',
      title,
      text,
      sources: [],
      anchors: [],
    });
    const small = indexPassages([
      made('one', 'Great great great', 'great great great great'),
      made('both', 'Other', 'the great dying, long ago, and much else besides'),
      made('titled', 'The Great Dying', 'long ago, and much else besides, and more'),
    ]);
    expect(searchWords(small, 'great dying').map((hit) => hit.passage.id)).toEqual([
      'story:titled',
      'story:both',
      'story:one',
    ]);
    // Its snippet is the sentence holding the most of the words matched.
    const [both] = searchWords(small, 'great dying').filter(
      (hit) => hit.passage.id === 'story:both',
    );
    expect(both === undefined ? '' : snippet(both.passage, both.matched)).toBe(
      'the great dying, long ago, and much else besides',
    );
    // The last word still being typed counts in the title too.
    expect(searchWords(small, 'great dyi')[0]?.passage.id).toBe('story:titled');
  });

  it('Given a word still being typed, Then it counts once, by the best word it begins, however many it begins (#1731)', () => {
    const made = (id: string, text: string): Passage => ({
      id: `why:${id}`,
      kind: 'why',
      title: id,
      text,
      sources: [],
      anchors: [],
    });
    const small = indexPassages([
      made('wave', 'a wave passing, and other things said at about the same length here'),
      made('many', 'a wavelength, a waveform and a wavefront, and other things said here'),
      made('none', 'nothing of the kind, only other things said at about this same length'),
    ]);
    const [first, second] = searchWords(small, 'wave');
    expect(first?.passage.id).toBe('why:wave');
    // The one only beginning it scores as its best such word: no more than one.
    const one = indexPassages([
      made('wave', 'a wave passing, and other things said at about the same length here'),
      made('many', 'a wavelength, and other things said here, at about the same length too'),
      made('none', 'nothing of the kind, only other things said at about this same length'),
    ]);
    expect(second?.score).toBeCloseTo(searchWords(one, 'wave')[1]?.score ?? NaN, 0);
  });

  it('Given nothing, or only common words, Then nothing is found', () => {
    expect(searchWords(index, '')).toEqual([]);
    expect(searchWords(index, 'the of and ')).toEqual([]);
  });

  it('Given many matches, Then no more than asked for are given, best first', () => {
    const hits = searchWords(index, 'Moon', 5);
    expect(hits).toHaveLength(5);
    const scores = hits.map((hit) => hit.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it('Given a hit, Then its snippet is the sentence that matched, cut when long', () => {
    const [hit] = searchWords(index, 'Stickney');
    if (hit === undefined) throw new Error('Stickney not found');
    expect(hit.passage.id).toBe('moon:phobos');
    expect(snippet(hit.passage, hit.matched)).toContain('Stickney');
    const long: Passage = {
      id: 'why:long',
      kind: 'why',
      title: 'Long',
      text: `${'word '.repeat(80)}end.`,
      sources: [],
      anchors: [],
    };
    const cut = snippet(long, ['absent'], 40);
    expect(cut).toHaveLength(40);
    expect(cut.endsWith('…')).toBe(true);
    expect(snippet({ ...long, text: '' }, [])).toBe('');
  });
});
