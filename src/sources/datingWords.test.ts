import { describe, expect, it } from 'vitest';

import claims from '../../public/data/humans/claims.json';
import genomes from '../../public/data/humans/genomes.json';
import { MILESTONES } from '../deepTime/milestones';
import { METHOD_IDS } from './datingMethods';
import { methodsNamedIn } from './datingWords';

/** Every hand-written record that says how it was dated, in words and as methods. */
const RECORDS: readonly { id: string; dating: string; methods: readonly string[] }[] = [
  ...claims.claims.map(({ id, dating, methods }) => ({ id: `claim ${id}`, dating, methods })),
  ...genomes.genomes.flatMap((genome) =>
    'dating' in genome && 'methods' in genome
      ? [{ id: `genome ${genome.id}`, dating: genome.dating, methods: genome.methods }]
      : [],
  ),
  // Deep time's milestones (#1485): each estimate's label, as the words that may name a method.
  ...MILESTONES.flatMap(({ id, estimates }) =>
    estimates.map(({ label, methods }, index) => ({
      id: `milestone ${id} ${String(index)}`,
      dating: label,
      methods,
    })),
  ),
];

describe('the methods a record’s words name (#1485)', () => {
  it('reads each method by its words, abbreviations by case', () => {
    expect(methodsNamedIn('Argon–argon dating of volcanic ash layers')).toEqual(['ar-ar']);
    expect(
      methodsNamedIn('Thermoluminescence of heated flints, and uranium-series and ESR of a tooth'),
    ).toEqual(['u-th', 'esr', 'tl']);
    expect(methodsNamedIn('Radiocarbon 38,440 ± 340 BP (GrA-46170)')).toEqual(['radiocarbon']);
    expect(methodsNamedIn('Older than about 47,000 years (OxA-X-2634-52)')).toEqual([
      'radiocarbon',
    ]);
  });

  it('tells luminescence from thermoluminescence, and amino-acid radiocarbon from amino-acid dating', () => {
    expect(methodsNamedIn('Luminescence dating of overlying sediments')).toEqual(['osl']);
    expect(methodsNamedIn('Thermoluminescence of burnt flints')).toEqual(['tl']);
    expect(methodsNamedIn('Single amino acid (hydroxyproline) radiocarbon dating')).toEqual([
      'radiocarbon',
    ]);
    expect(methodsNamedIn('Amino acid dating of fossils')).toEqual(['aar']);
  });

  it('reads the deep-time clocks: lead, samarium–neodymium and rhenium–osmium', () => {
    expect(methodsNamedIn('Oldest solids (lead dating of meteorite inclusions)')).toEqual(['u-pb']);
    expect(methodsNamedIn('a 146Sm-142Nd isochron')).toEqual(['sm-nd']);
    expect(methodsNamedIn('Rhenium/osmium geochronology')).toEqual(['re-os']);
  });

  it('names none in words that give no method', () => {
    expect(methodsNamedIn('As reported by Harvati et al.')).toEqual([]);
  });
});

describe('the hand-written records’ methods (#1485)', () => {
  it('Given each claim and dated genome, Then its methods are dating methods, "unknown" alone', () => {
    const wrong = RECORDS.filter(
      ({ methods }) =>
        methods.some((method) => !(METHOD_IDS as readonly string[]).includes(method)) ||
        (methods.includes('unknown') && methods.length > 1),
    );
    expect(wrong.map(({ id }) => id)).toEqual([]);
  });

  it('Given each record’s words, Then its methods hold every method they name, so the two cannot drift', () => {
    const drifted = RECORDS.flatMap(({ id, dating, methods }) => {
      const missing = methodsNamedIn(dating).filter((method) => !methods.includes(method));
      return missing.length === 0 ? [] : [`${id}: ${missing.join(', ')}`];
    });
    expect(drifted).toEqual([]);
  });

  it('Given Jebel Irhoud, Then it was dated by thermoluminescence, uranium-series and ESR', () => {
    const irhoud = RECORDS.find(({ id }) => id === 'claim jebel-irhoud');
    expect(irhoud?.methods).toEqual(['u-th', 'tl', 'esr']);
  });
});
