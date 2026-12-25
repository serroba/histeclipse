import { describe, expect, it } from 'vitest';

import papers from '../../public/data/papers.json';
import passageData from '../../public/data/passages.json';
import { spokenName, type PaperAuthors } from './paperAuthors';

const DATA = papers as PaperAuthors;
const PASSAGES: readonly { readonly id: string }[] = passageData.passages;
const paper = (doi: string) => DATA.papers.find((each) => each.doi === doi);
const authors = (doi: string) =>
  paper(doi)?.authors.map((author) => spokenName(DATA.people[author] ?? ''));

describe('who wrote the papers the site cites', () => {
  it('Given Herto’s paper, Then it names all its authors, not only the first', () => {
    expect(paper('10.1038/nature01669')?.name).toMatch(/^White .* 2003$/);
    expect(authors('10.1038/nature01669')).toEqual(
      expect.arrayContaining(['Tim D. White', 'Berhane Asfaw', 'Gen Suwa']),
    );
  });

  it('leads each paper to passages that are there', () => {
    const ids = new Set(PASSAGES.map((passage) => passage.id));
    const lost = DATA.papers.flatMap((each) => each.shown.filter((id) => !ids.has(id)));
    expect(lost).toEqual([]);
    expect(paper('10.1038/nature01669')?.shown).toContain('human:herto');
  });

  it('lists each paper once, and nobody who wrote none of them', () => {
    expect(new Set(DATA.papers.map((each) => each.doi)).size).toBe(DATA.papers.length);
    const wrote = new Set(DATA.papers.flatMap((each) => each.authors));
    expect(wrote.size).toBe(DATA.people.length);
  });

  it('says a name as it is said, and an organisation’s as it is', () => {
    expect(spokenName('White, Tim D.')).toBe('Tim D. White');
    expect(spokenName('LIGO Scientific Collaboration')).toBe('LIGO Scientific Collaboration');
  });
});
