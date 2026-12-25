import { describe, expect, it } from 'vitest';

import claims from '../../../public/data/humans/claims.json';
import { humansAt, type HumanClaims } from '../../data/humanClaims';
import { parseViewState } from '../../state/url';
import { indexPassages, searchWords } from '../../text/wordSearch';
import { humanPassages } from './passages';

const DATA = claims as unknown as HumanClaims;
const passages = humanPassages(DATA);
const byId = (id: string) => passages.find((passage) => passage.id === `human:${id}`);

describe('the human finds as passages for search', () => {
  it('are one for each find, in the list’s order', () => {
    expect(passages.map((passage) => passage.id)).toEqual(
      DATA.claims.map((claim) => `human:${claim.id}`),
    );
  });

  it.each([
    ['Tim White', 'human:herto'],
    ['Herto', 'human:herto'],
    ['idaltu', 'human:herto'],
    ['Bodo', 'human:bodo'],
  ])('Given a search for %s, Then its find comes first', (query, id) => {
    expect(searchWords(indexPassages(passages), query)[0]?.passage.id).toBe(id);
  });

  it('open Herto over its place, its card picked, its papers named', () => {
    const herto = byId('herto');
    expect(herto?.title).toBe('Herto: Homo sapiens, 154–160 ka');
    expect(herto?.cite).toContain('White et al. 2003, Nature');
    expect(herto?.text).not.toContain('](doi:');
    expect(herto?.anchors).toEqual([
      expect.objectContaining({
        pick: 'human:herto',
        view: 'layers=humans&ma=0.157&scale=ice&cam=10.3000,40.5000,2.20',
      }),
    ]);
  });

  it('open every find with a place at a moment the globe shows it', () => {
    for (const claim of DATA.claims) {
      if (claim.place === null) continue;
      const view = byId(claim.id)?.anchors[0]?.view ?? '';
      const { state } = parseViewState(view, new Date('2026-01-01T00:00:00Z'));
      expect(state.deepScale, claim.id).toBe('ice');
      const shown = humansAt(DATA, (state.ma ?? 0) * 1000).sites.map((site) => site.id);
      expect(shown, claim.id).toContain(claim.id);
    }
  });

  it('name one with no place by the question it answers, with nowhere to turn to', () => {
    const why = byId('why-demography');
    expect(why?.title).toMatch(/^Why did Neanderthals die out\? Too few to last/);
    expect(why?.anchors[0]?.at).toBeUndefined();
    expect(why?.anchors[0]?.view).not.toContain('cam=');
  });

  it('say so where a find is not directly dated', () => {
    expect(byId('forbes-quarry')?.title).toContain('not directly dated');
  });
});
