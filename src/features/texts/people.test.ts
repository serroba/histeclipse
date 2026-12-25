import { describe, expect, it } from 'vitest';

import type { PaperAuthors } from '../../data/paperAuthors';
import { paperIndex } from './papers';
import { peopleIndex } from './people';

const paper = (doi: string, name: string, authors: number[], shown: string[] = []) => ({
  doi,
  name,
  title: `On ${doi}`,
  journal: 'a journal',
  year: 2003,
  authors,
  shown,
});
const CREDITS: PaperAuthors = {
  schemaVersion: 1,
  sources: ['crossref'],
  credit: 'Crossref',
  licence: 'Facts',
  accessed: '2026-12-25',
  changes: 'None',
  people: ['Asfaw, Berhane', 'White, Randall', 'White, Tim D.', 'Whitehouse, Tim', 'Tim, White'],
  papers: [
    paper('10.1000/a', 'Two authors, 2003', [2, 0], ['human:herto', 'why:gone']),
    paper('10.1000/b', 'White alone, 2003', [2]),
    paper('10.1000/c', 'Another White, 2020', [1]),
    paper('10.1000/d', 'Whitehouse alone, 2002', [3]),
    // The registry holds this one, abbot2011.
    paper('10.1029/2011jd015927', 'In the registry', [0]),
  ],
};
const HERTO = {
  id: 'human:herto',
  kind: 'human-find' as const,
  title: 'Herto',
  text: 'Herto.',
  sources: [],
  anchors: [{ body: 'earth' as const, view: 'layers=humans' }],
};
const people = peopleIndex(CREDITS);
const names = (query: string, typing = false) => people.find(query, typing).map((p) => p.name);

describe('the people who wrote the papers', () => {
  it('Given a name, in either order or by an initial, Then finds who bears it', () => {
    expect(names('Tim White')[0]).toBe('Tim D. White');
    expect(names('white tim d')).toEqual(['Tim D. White']);
    expect(names('T White')).toContain('Tim D. White');
    expect(names('Tim White')).not.toContain('Randall White');
  });

  it('puts the surname first, then who wrote most', () => {
    expect(names('white')).toEqual(['Tim D. White', 'Randall White']);
    expect(names('white', true)).toEqual([
      'Tim D. White',
      'Randall White',
      'Tim Whitehouse',
      'White Tim',
    ]);
    expect(people.find('white', false)[0]?.papers).toEqual(['10.1000/a', '10.1000/b']);
  });

  it('takes the start of a name only while it is being typed for papers', () => {
    expect(names('whiteh')).toEqual([]);
    expect(names('whiteh', true)).toEqual(['Tim Whitehouse']);
  });

  it('takes one word alone for a surname, unless papers are being searched', () => {
    expect(names('berhane')).toEqual([]);
    expect(names('berhane', true)).toEqual(['Berhane Asfaw']);
  });

  it('finds nobody for nothing, a lone letter or a year', () => {
    expect(names('')).toEqual([]);
    expect(names('t', true)).toEqual([]);
    expect(names('white 2003')).toEqual([]);
  });
});

describe('the papers, by all who wrote them', () => {
  const index = paperIndex([HERTO], CREDITS);

  it('Given a person’s name, Then gives what they wrote and no one else’s', () => {
    expect(index.papers('Tim D. White').map((p) => p.url)).toEqual(
      expect.arrayContaining(['https://doi.org/10.1000/a', 'https://doi.org/10.1000/b']),
    );
    expect(index.papers('Tim D. White').map((p) => p.name)).not.toContain('Another White, 2020');
  });

  it('finds a paper by a co-author its short name leaves out, the registry’s too', () => {
    const found = index.papers('Berhane Asfaw').map((p) => p.id);
    expect(found).toContain('doi:10.1000/a');
    expect(found).toContain('source:abbot2011');
    expect(found).not.toContain('doi:10.1029/2011jd015927');
  });

  it('leads a paper cited by its DOI to where it is shown, and tells its title and authors', () => {
    const [paper] = index.papers('2003 White Asfaw');
    expect(paper?.destinations.map((d) => d.node)).toEqual(['human:herto']);
    expect(paper?.citation).toBe('On 10.1000/a. a journal (2003). Tim D. White, Berhane Asfaw');
  });

  it('without the authors’ file finds nobody, and the registry’s papers still', () => {
    const plain = paperIndex([]);
    expect(plain.people('Tim White', true)).toEqual([]);
    expect(plain.papers('Voigt Koll 2011').map((p) => p.id)).toContain('source:abbot2011');
  });
});
