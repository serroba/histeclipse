import { describe, expect, it } from 'vitest';

import volcanoes from '../../public/data/volcanoes.json';
import {
  METHOD_IDS,
  METHODS,
  VOLCANO_EVIDENCE_KNOWN,
  knownMethods,
  methodCard,
  methodsOfGenomeDating,
  methodsOfVolcanoEvidence,
  tallyMethods,
} from './datingMethods';
import { SOURCES } from './registry';
import dating from './whys/dating.json';

describe('the dating methods (#1485)', () => {
  it('Given every method, Then it says what it is in a sentence or more, on registered sources', () => {
    for (const id of METHOD_IDS) {
      const method = METHODS[id];
      expect(method.name.length).toBeGreaterThan(2);
      expect(['clock', 'basis']).toContain(method.kind);
      expect(method.how.length).toBeGreaterThan(40);
      for (const source of method.sources) expect(SOURCES).toHaveProperty(source);
    }
  });

  it('Given every clock, Then it rests on at least one source; and the why "How was this dated?" names them all', () => {
    const named = new Set<string>(dating.sources);
    for (const id of METHOD_IDS) {
      if (METHODS[id].kind === 'clock') expect(METHODS[id].sources.length).toBeGreaterThan(0);
      for (const source of METHODS[id].sources) expect(named).toContain(source);
    }
  });

  it('Given a reach, Then it names the source that states it', () => {
    for (const id of METHOD_IDS) {
      const { reaches, sources } = METHODS[id];
      if (reaches === undefined) continue;
      const names = sources.map((source) => SOURCES[source].name.split(/[ ,]/)[0] ?? '');
      expect(names.some((name) => reaches.includes(name))).toBe(true);
    }
  });

  it('reads a data file’s ids as methods, passing over any it does not know', () => {
    expect(knownMethods(['u-th', 'tl', 'toString', 'phrenology'])).toEqual(['u-th', 'tl']);
  });
});

describe('the Smithsonian GVP’s evidence, as methods', () => {
  it('Given the served eruptions, Then every evidence category they use is one the mapping knows', () => {
    for (const category of volcanoes.evidence) expect(VOLCANO_EVIDENCE_KNOWN).toContain(category);
  });

  it('Given each category, Then it reads as registered methods', () => {
    for (const category of VOLCANO_EVIDENCE_KNOWN) {
      for (const method of methodsOfVolcanoEvidence(category)) expect(METHOD_IDS).toContain(method);
    }
  });

  it('reads the clocks, the records and the unknown', () => {
    expect(methodsOfVolcanoEvidence('Correlation: Tephrochronology')).toEqual(['tephra']);
    expect(methodsOfVolcanoEvidence('Isotopic: 14C (uncalibrated)')).toEqual(['radiocarbon']);
    expect(methodsOfVolcanoEvidence('Isotopic: Ar/Ar')).toEqual(['ar-ar']);
    expect(methodsOfVolcanoEvidence('Sidereal: Varve Count')).toEqual(['varves']);
    expect(methodsOfVolcanoEvidence('Observations: Reported')).toEqual(['record']);
    expect(methodsOfVolcanoEvidence('Uncertain')).toEqual(['unknown']);
    expect(methodsOfVolcanoEvidence(null)).toEqual(['unknown']);
    // A category with no card of its own reads as none; so would one the GVP adds later.
    expect(methodsOfVolcanoEvidence('Chem/Bio: Lichenometry')).toEqual([]);
    expect(methodsOfVolcanoEvidence('Something new')).toEqual([]);
  });
});

describe('the AADR’s notes on how each person was dated, as methods', () => {
  it('reads its two common answers', () => {
    expect(methodsOfGenomeDating('radiocarbon on the remains')).toEqual(['radiocarbon']);
    expect(methodsOfGenomeDating('archaeological context')).toEqual(['context']);
    expect(methodsOfGenomeDating('Archaeological: Context based on VSL003')).toEqual(['context']);
  });

  it('reads a date through dated relatives as genetic links and radiocarbon', () => {
    expect(
      methodsOfGenomeDating('Method: Tethering to radiocarbon dated close genetic relativ'),
    ).toEqual(['genetic-links', 'radiocarbon']);
    expect(methodsOfGenomeDating('Method: Radiocarbon dated close genetic relatives')).toEqual([
      'genetic-links',
      'radiocarbon',
    ]);
    expect(methodsOfGenomeDating('Genetic: IBD to modern sample')).toEqual(['genetic-links']);
  });

  it('reads known deaths and history as records; leaves a one-off note as none', () => {
    expect(methodsOfGenomeDating('Known: death date of this historic individual')).toEqual([
      'record',
    ]);
    expect(methodsOfGenomeDating('Historical: Pre-European settlement')).toEqual(['record']);
    expect(methodsOfGenomeDating('Method: Ignore date of 5304-5061 calBCE')).toEqual([]);
    expect(methodsOfGenomeDating(null)).toEqual(['unknown']);
  });
});

describe('counting and telling the methods', () => {
  it('counts each part once per method, most first, then in the registry’s order', () => {
    expect(
      tallyMethods([['record'], ['tephra'], ['tephra', 'tephra'], ['radiocarbon'], []]),
    ).toEqual([
      { method: 'tephra', count: 2 },
      { method: 'radiocarbon', count: 1 },
      { method: 'record', count: 1 },
    ]);
  });

  it('Given a method opened from a record, Then its card says what it dated, how the source put it, its reach and its sources', () => {
    const card = methodCard('ice-layers', 'This eruption', 'Sidereal: Ice Core');
    expect(card.title).toBe('How was this dated? Ice-core layers');
    expect(card.facts).toEqual([
      ['Dated', 'This eruption'],
      ['As the source puts it', 'Sidereal: Ice Core'],
      ['Reaches', 'Counted back 60,000 years in Greenland ([Svensson et al. 2008](svensson2008)).'],
    ]);
    expect(card.note).toBe(METHODS['ice-layers'].how);
    expect(card.links).toEqual([
      { label: 'Svensson et al. 2008, GICC05', href: 'https://doi.org/10.5194/cp-4-47-2008' },
    ]);
  });

  it('Given a method with no sources and no reach, Then its card has neither', () => {
    const card = methodCard('record', 'All 3 of these eruptions');
    expect(card.facts).toEqual([['Dated', 'All 3 of these eruptions']]);
    expect(card.links).toEqual([]);
  });
});
