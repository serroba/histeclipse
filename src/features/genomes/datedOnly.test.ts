import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import served from '../../../public/data/genomes/aadr.json';
import { GenomesSchema } from '../../data/ancientGenomes';
import { methodsOfGenomeDating } from '../../sources/datingMethods';
import { keepDated, onlyGenomesText } from './datedOnly';

const genomes = v.parse(GenomesSchema, served);
const index = (words: string) => genomes.datings.indexOf(words);

describe('ancient genomes with one dating method picked (#1485)', () => {
  it('Given no method, Then every dating is kept', () => {
    const keep = keepDated(genomes, null);
    expect(genomes.datings.every((_, at) => keep(at))).toBe(true);
  });

  it('Given radiocarbon, Then the remains dated directly and those tethered to dated kin, not context', () => {
    const keep = keepDated(genomes, 'radiocarbon');
    expect(keep(index('radiocarbon on the remains'))).toBe(true);
    expect(keep(index('archaeological context'))).toBe(false);
    for (const [at, words] of genomes.datings.entries())
      expect(keep(at), String(words)).toBe(methodsOfGenomeDating(words).includes('radiocarbon'));
    expect(keep(genomes.datings.length)).toBe(false);
  });

  it('Given a method, Then the line says how many it dated in all; one, in a word', () => {
    const direct = genomes.genomes.filter(([, , , , at]) => keepDated(genomes, 'radiocarbon')(at));
    expect(onlyGenomesText(genomes, 'radiocarbon')).toBe(
      `Only the genomes dated by Radiocarbon: ${direct.length.toLocaleString('en')} in all.`,
    );
    const first = genomes.genomes.slice(0, 1);
    const one = { ...genomes, genomes: first };
    const [, , , , at] = first[0] ?? [0, 0, 0, 0, 0];
    const method = methodsOfGenomeDating(genomes.datings[at] ?? null)[0] ?? 'unknown';
    expect(onlyGenomesText(one, method)).toMatch(/: one in all\.$/);
  });
});
