import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flight.json';
import why from '../../sources/whys/flight.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DISPUTES } from './disputes';
import { FLIGHT_FINDS, type Claim, type FlightFind } from './finds';
import { BAT_TEETH, OPEN_QUESTION, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const DATA = sites as StoryFinds;

function claimsOf(find: FlightFind): Claim[] {
  return [
    find.wing,
    find.flew,
    find.when,
    find.what,
    find.size,
    find.argued,
    find.unread,
    find.ethics,
    find.where,
  ].filter((claim): claim is Claim => claim !== undefined);
}

const STORY_CLAIMS: readonly Claim[] = [
  ...STAGES.map((stage) => stage.defined),
  ...ROWS.map((row) => row.about),
  ...SHOWN,
  ...OPEN_QUESTION,
  BAT_TEETH,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const ALL_CLAIMS: readonly Claim[] = [...FLIGHT_FINDS.flatMap(claimsOf), ...STORY_CLAIMS];

const find = (id: string): FlightFind => {
  const each = FLIGHT_FINDS.find((candidate) => candidate.id === id);
  if (each === undefined) throw new Error(`no ${id}`);
  return each;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');

describe('Flight, four times’ finds’ text (#1763)', () => {
  it('names the same finds as the places file, each once, both ways, oldest first', () => {
    const ids = FLIGHT_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(30);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of ALL_CLAIMS) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every find a wing the key has, and every wing a find', () => {
    expect(new Set(FLIGHT_FINDS.map((each) => each.stage))).toEqual(
      new Set(STAGES.map((stage) => stage.id)),
    );
  });

  it('puts every find on a row the figure has, on the row of its wing', () => {
    const rows = new Set<string>(ROWS.map((row) => row.id));
    const rowOfStage = {
      'body-wall': 'insects',
      'one-finger': 'pterosaurs',
      feathers: 'birds',
      hand: 'bats',
      rod: 'scansoriopterygids',
      'not-flier': 'rhyniognatha',
      kin: 'lagerpetids',
    } as const;
    for (const each of FLIGHT_FINDS) {
      expect(rows.has(each.row), each.id).toBe(true);
      expect(each.row, each.id).toBe(rowOfStage[each.stage]);
    }
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of FLIGHT_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toContain(`${String(ma)} Ma here`);
    }
  });

  it('keeps the rulings on the key: Rhyniognatha and the lagerpetids outside the wings, Yi and Ambopteryx gliders, Srokalarva by lineage only', () => {
    expect(find('rhyniognatha-hirsti').stage).toBe('not-flier');
    expect(find('lagerpetids-pterosaur-kin').stage).toBe('kin');
    for (const id of ['yi-qi', 'ambopteryx']) {
      expect(find(id), id).toMatchObject({ stage: 'rod', glider: true });
    }
    expect(FLIGHT_FINDS.filter((each) => each.glider === true)).toHaveLength(2);
    expect(FLIGHT_FINDS.filter((each) => each.lineageOnly === true).map((each) => each.id)).toEqual(
      ['srokalarva-berthei'],
    );
    expect(find('microraptor').elsewhere).toContain('Feathered animals');
  });

  it('applies the second check and the rulings: the hedges, the pages, the counts not claimed', () => {
    const rod = STAGES.find((stage) => stage.id === 'rod');
    expect(rod?.defined.text).toContain('the intriguing possibility');
    expect(find('yi-qi').wing.text).toContain('the intriguing possibility');
    expect(SHOWN.some((claim) => claim.text.includes('the intriguing possibility'))).toBe(true);
    expect(allText('darwinopterus-modularis')).toContain('“Two eggs preserved');
    expect(allText('darwinopterus-modularis')).toContain('no count is claimed');
    expect(allText('darwinopterus-modularis')).not.toMatch(/\ban egg\b/);
    expect(allText('quetzalcoatlus-giants-launch')).toContain('anteroposterior diaphysis');
    expect(allText('meganeura-monyi')).toMatch(/according to \[Carpenter \(1960\)\]\(doi:/);
    expect(allText('hamipterus-eggs-embryos')).not.toMatch(/p\. 1198/);
    expect(allText('delitzschala-bitterfeldensis')).not.toMatch(/the oldest winged insect/i);
    expect(find('srokalarva-berthei').size?.sources).toEqual(['haug2016Erratum']);
    expect(allText('onychonycteris-finneyi')).toContain('41˚51.872');
    expect(allText('onychonycteris-finneyi')).toContain('could not be read');
    expect(allText('alcione-elainus')).toContain('longrich2018Correction');
    expect(find('prosphex-anthophilos').ethics?.sources).toEqual(
      expect.arrayContaining(['svp2020', 'haug2020']),
    );
    expect(FLIGHT_FINDS.filter((each) => each.ethics !== undefined)).toHaveLength(1);
  });

  it('leaves out what the rulings dropped: Eugereon, the bats’ teeth and the trees-or-ground card as finds', () => {
    const ids = FLIGHT_FINDS.map((each) => each.id);
    for (const dropped of ['eugereon-boeckingi', 'bat-teeth-first', 'flight-origin-dispute']) {
      expect(ids).not.toContain(dropped);
    }
    expect(BAT_TEETH.text).toContain('neither is a find');
    for (const claim of ALL_CLAIMS) expect(claim.text).not.toMatch(/Rosová|Tchirkovaea/);
  });

  it('shows the twelve disputes both ways, the two-legged launch labelled second-hand', () => {
    expect(DISPUTES.map((dispute) => dispute.id)).toEqual([
      'insect-wings',
      'oxygen',
      'nymph-wings',
      'pycnofibres',
      'launch',
      'flightless-giants',
      'daohugou-age',
      'trees-or-ground',
      'bats-flight-or-echolocation',
      'bird-flight',
      'rhyniognatha',
      'meganeura-wingspan',
    ]);
    for (const dispute of DISPUTES) expect(dispute.claims.length, dispute.id).toBeGreaterThan(1);
    const launch = DISPUTES.find((dispute) => dispute.id === 'launch');
    expect(launch?.claims[1]?.text).toMatch(/^On two legs, read here second-hand only/);
    const bats = DISPUTES.find((dispute) => dispute.id === 'bats-flight-or-echolocation');
    expect(bats?.claims.at(-1)?.text).toContain('could not be read');
    const span = DISPUTES.find((dispute) => dispute.id === 'meganeura-wingspan');
    expect(span?.claims.flatMap((claim) => claim.sources)).toEqual(
      expect.arrayContaining(['shearKukalovaPeck1990', 'harrison2010', 'nel2018']),
    );
  });

  it('asks why only three vertebrate wings, and does not answer it', () => {
    expect(OPEN_QUESTION[0]?.text).toMatch(/^An open question/);
    expect(OPEN_QUESTION.some((claim) => claim.text.includes('not a test'))).toBe(true);
  });

  it('uses the bat-flight review for bats only, and quotes the preprint as a preprint', () => {
    for (const claim of ALL_CLAIMS) {
      if (claim.sources.includes('brucePatel2018') && claim !== UNREAD) {
        expect(claim.text, claim.text).toMatch(/preprint/);
      }
    }
    const rhyniognatha = DISPUTES.find((dispute) => dispute.id === 'rhyniognatha');
    expect(rhyniognatha?.claims.at(-1)?.text).toContain('used here for bats only');
  });

  it('names the unread papers only as unread, linked by DOI: each one said not read somewhere', () => {
    const doi = /\]\(doi:([^)]+)\)/g;
    const saidUnread = new Set(
      ALL_CLAIMS.filter((claim) => /could not be read|^Not read in full/.test(claim.text)).flatMap(
        (claim) => [...claim.text.matchAll(doi)].map((match) => match[1]),
      ),
    );
    const linked = ALL_CLAIMS.flatMap((claim) =>
      [...claim.text.matchAll(doi)].map((match) => match[1]),
    );
    expect(linked.length).toBeGreaterThan(0);
    for (const each of linked) expect(saidUnread, each).toContain(each);
  });

  it('lists in the layer’s why every source its finds and notes cite, and the places’ own', () => {
    const cited = new Set([
      ...ALL_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'gplates',
      'paleodem',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
