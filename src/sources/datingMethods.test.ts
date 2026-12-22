import { describe, expect, it } from 'vitest';

import volcanoes from '../../public/data/volcanoes.json';
import {
  aboutMethod,
  METHOD_IDS,
  METHODS,
  VOLCANO_EVIDENCE_KNOWN,
  knownMethods,
  methodCard,
  methodsOfGenomeDating,
  methodsOfVolcanoEvidence,
  tallyMethods,
  type ExplainerPart,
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

  it('Given a clock told part by part (#1484), Then each part quotes a source the method links to', () => {
    const told = METHOD_IDS.filter((id) => METHODS[id].explainer !== undefined);
    expect(told).toEqual(
      expect.arrayContaining([
        'k-ar',
        'ar-ar',
        'u-pb',
        'magnetostratigraphy',
        'archaeomagnetism',
        'dendro',
      ]),
    );
    for (const id of told) {
      const { explainer, sources } = METHODS[id];
      const parts: readonly ExplainerPart[] =
        explainer === undefined ? [] : Object.values(explainer);
      for (const part of parts) {
        expect(part.text.length).toBeGreaterThan(40);
        expect(part.quote.length).toBeGreaterThan(20);
        expect(['full text', 'abstract', 'title']).toContain(part.read);
        expect(sources).toContain(part.source);
      }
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

  it('Given a clock told part by part (#1488), Then its card gives each part in order, its reach among them, each with its source’s words', () => {
    const card = methodCard('ar-ar', 'This find', 'Argon–argon dates for the Bed I tuffs');
    expect(card.facts.map(([label]) => label)).toEqual([
      'Dated',
      'As the source puts it',
      'What starts the clock',
      'What ticks',
      'What is measured',
      'Reaches',
      'What can go wrong',
      'On the globe',
    ]);
    expect(card.facts[3]?.[1]).toBe(
      'Potassium-40 decays, partly to argon-40 and partly to calcium-40; half of it is gone in about 1.3 billion years. “⁴⁰K undergoes a branched decay to ⁴⁰Ar and ⁴⁰Ca with a total half-life of ca. 1.3 Ga” ([Carter et al. 2020](carter2020), its text)',
    );
    expect(card.facts[7]?.[1]).toContain('Olduvai Gorge');
    expect(card.facts[7]?.[1]).toContain('([Deino 2012](deino2012), its abstract)');
    expect(card.links).toEqual([
      {
        label: 'Merrihue & Turner 1966',
        href: 'https://doi.org/10.1029/JZ071i011p02852',
      },
      { label: 'Carter et al. 2020', href: 'https://doi.org/10.5194/gchron-2-355-2020' },
      { label: 'Schaen et al. 2021', href: 'https://doi.org/10.1130/B35560.1' },
      { label: 'Renne et al. 1997', href: 'https://doi.org/10.1126/science.277.5330.1279' },
      { label: 'Deino 2012', href: 'https://doi.org/10.1016/j.jhevol.2012.05.004' },
    ]);
  });

  it('Given a clock on its own, Then its card gives the same parts, with no record', () => {
    const card = aboutMethod('k-ar');
    expect(card.title).toBe('Potassium–argon: how it dates');
    expect(card.facts.map(([label]) => label)).toEqual([
      'What starts the clock',
      'What ticks',
      'What is measured',
      'What can go wrong',
      'On the globe',
    ]);
    expect(card.facts[4]?.[1]).toContain(
      '([Leakey, Evernden & Curtis 1961](leakey1961), its title)',
    );
  });

  it('Given uranium–lead from the Jack Hills zircon (#1489), Then its two clocks, the concordia, lead loss and Jack Hills, each quoted', () => {
    const card = methodCard('u-pb', 'Jack Hills zircon');
    const fact = (label: string) => card.facts.find(([each]) => each === label)?.[1] ?? '';
    expect(fact('What starts the clock')).toContain(
      'the zircon lattice effectively excludes common lead',
    );
    expect(fact('What ticks')).toContain('[Jaffey et al. 1971](jaffey1971)');
    expect(fact('What ticks')).toContain('([Vermeesch 2018](vermeesch2018), its text)');
    expect(fact('What is measured')).toContain('[Wetherill 1956](wetherill1956)');
    expect(fact('Reaches')).toContain('4,404 million years');
    expect(fact('Reaches')).toContain('[Patterson 1956](patterson1956)');
    expect(fact('What can go wrong')).toContain('‘discordia’ line');
    expect(fact('On the globe')).toContain('([Wilde et al. 2001](wilde2001), its abstract)');
    expect(card.links).toEqual([
      { label: 'Pârlea et al. 2026', href: 'https://doi.org/10.1016/j.mex.2026.104014' },
      { label: 'Jaffey et al. 1971', href: 'https://doi.org/10.1103/PhysRevC.4.1889' },
      { label: 'Vermeesch 2018', href: 'https://doi.org/10.1016/j.gsf.2018.04.001' },
      { label: 'Wetherill 1956', href: 'https://doi.org/10.1029/TR037i003p00320' },
      { label: 'Wilde et al. 2001', href: 'https://doi.org/10.1038/35051550' },
      { label: 'Patterson 1956', href: 'https://doi.org/10.1016/0016-7037(56)90036-9' },
    ]);
  });

  it('Given the magnetic field as a clock (#1490), Then polarity reads flips dated by potassium–argon, and archaeomagnetism a hearth’s last cooling', () => {
    const polarity = aboutMethod('magnetostratigraphy');
    const fact = (card: typeof polarity, label: string) =>
      card.facts.find(([each]) => each === label)?.[1] ?? '';
    expect(fact(polarity, 'What ticks')).toContain('they are worldwide phenomena');
    expect(fact(polarity, 'What is measured')).toContain('determined by the K–Ar method');
    expect(fact(polarity, 'Reaches')).toContain('773,000 years ago ([Kono 2024](kono2024))');
    expect(fact(polarity, 'On the globe')).toContain('[Vine & Matthews 1963](vine1963)');
    expect(polarity.links).toEqual([
      { label: 'Kono 2024', href: 'https://doi.org/10.2183/pjab.100.031' },
      {
        label: 'GTS 2020: Geomagnetic Polarity Time Scale',
        href: 'https://doi.org/10.1016/B978-0-12-824360-2.00005-X',
      },
      { label: 'Vine & Matthews 1963', href: 'https://doi.org/10.1038/199947a0' },
    ]);
    const hearth = aboutMethod('archaeomagnetism');
    expect(fact(hearth, 'What starts the clock')).toContain('TRM is obtained on cooling');
    expect(fact(hearth, 'What ticks')).toContain(
      '([Mukhopadhyay et al. 2025](mukhopadhyay2025), its text)',
    );
    expect(fact(hearth, 'On the globe')).toContain('Laschamp');
    expect(fact(hearth, 'Reaches')).toContain('50,000 years');
    expect(fact(hearth, 'Reaches')).toContain('[GEOMAGIA50](geomagia50)');
  });

  it('Given archaeomagnetism (#1490), Then GEOMAGIA50 is a link only: no licence is stated, so none of its data is bundled', () => {
    expect(aboutMethod('archaeomagnetism').links).toContainEqual({
      label: 'GEOMAGIA50',
      href: 'https://geomagia.gfz-potsdam.de/',
    });
    expect(SOURCES.geomagia50.licence).toContain('Linked only, not bundled');
  });

  it('Given tree rings (#1491), Then the bark edge, annual rings, crossdating, cockchafer and the Vikings in 1021, each quoted', () => {
    const card = aboutMethod('dendro');
    const fact = (label: string) => card.facts.find(([each]) => each === label)?.[1] ?? '';
    expect(fact('What starts the clock')).toContain('the exact felling year of the tree');
    expect(fact('What ticks')).toContain('([Miyake et al. 2012](miyake2012), its abstract)');
    expect(fact('What is measured')).toContain('could be crossdated');
    expect(fact('What can go wrong')).toContain('cockchafer');
    expect(fact('On the globe')).toContain('L’Anse aux Meadows');
    expect(fact('On the globe')).toContain('([Kuitems et al. 2022](kuitems2022), its text)');
  });

  it('Given luminescence (#1492), Then daylight or fire empties the store, radiation fills it, and Madjedbebe and Jebel Irhoud show it', () => {
    const optical = aboutMethod('osl');
    const fact = (card: typeof optical, label: string) =>
      card.facts.find(([each]) => each === label)?.[1] ?? '';
    expect(fact(optical, 'What starts the clock')).toContain('less than a minute in sunlight');
    expect(fact(optical, 'What is measured')).toContain('dividing the De by the dose rate');
    expect(fact(optical, 'What can go wrong')).toContain('saturation of the OSL signal');
    expect(fact(optical, 'On the globe')).toContain(
      '([Clarkson et al. 2017](clarkson2017), its abstract)',
    );
    const heat = aboutMethod('tl');
    expect(fact(heat, 'What starts the clock')).toContain('heated to high temperatures in a fire');
    expect(fact(heat, 'Reaches')).toContain('[Richter et al. 2017](richter2017)');
    expect(fact(heat, 'On the globe')).toContain('315 ± 34 thousand years ago');
  });

  it('Given a method with no sources and no reach, Then its card has neither', () => {
    const card = methodCard('record', 'All 3 of these eruptions');
    expect(card.facts).toEqual([['Dated', 'All 3 of these eruptions']]);
    expect(card.links).toEqual([]);
  });
});

it('distinguishes the Rising Star deposit from the tooth and heated flints at Jebel Irhoud (#1499)', () => {
  const card = aboutMethod('esr');
  const facts = Object.fromEntries(card.facts);
  expect(facts['What ticks']).toContain('electrons');
  expect(facts['What can go wrong']).toContain('uranium');
  expect(facts['On the globe']).toContain('236,000–335,000');
  expect(facts['On the globe']).toContain('286 ± 32 thousand');
  expect(facts['On the globe']).toContain('315,000 ± 34,000');
  expect(card.links.map(({ href }) => href)).toEqual([
    'https://doi.org/10.7554/eLife.24231',
    'https://doi.org/10.1038/nature22335',
  ]);
});
