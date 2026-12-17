import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import why from '../../sources/whys/dinosaurs.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DISPUTES } from './disputes';
import { DINOSAUR_FINDS, type Claim, type DinosaurFind } from './finds';
import { LINEAGES } from './lineage';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';

const DATA = sites as StoryFinds;

function claimsOf(find: DinosaurFind): Claim[] {
  return [
    find.when,
    find.what,
    find.size,
    find.argued,
    find.notices,
    find.unread,
    find.where,
  ].filter((claim): claim is Claim => claim !== undefined);
}

const STORY_CLAIMS: readonly Claim[] = [
  ...LINEAGES.map((lineage) => lineage.defined),
  ...ROWS.map((row) => row.about),
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const ALL_CLAIMS: readonly Claim[] = [...DINOSAUR_FINDS.flatMap(claimsOf), ...STORY_CLAIMS];
const ALL_TEXT = ALL_CLAIMS.map((claim) => claim.text).join(' ');

const find = (id: string): DinosaurFind => {
  const each = DINOSAUR_FINDS.find((candidate) => candidate.id === id);
  if (each === undefined) throw new Error(`no ${id}`);
  return each;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');
const dispute = (id: string) => DISPUTES.find((each) => each.id === id);
const disputeText = (id: string): string =>
  (dispute(id)?.claims ?? []).map((claim) => claim.text).join(' ');

describe('the dinosaurs’ finds’ text (#1767)', () => {
  it('names the same finds as the places file, each once, both ways, oldest first', () => {
    const ids = DINOSAUR_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(36);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of ALL_CLAIMS) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every find a lineage the key has, and every lineage but the birds’ hand-over a find', () => {
    const keyed = new Set(LINEAGES.map((lineage) => lineage.id));
    for (const each of DINOSAUR_FINDS) expect(keyed.has(each.lineage), each.id).toBe(true);
    expect(new Set(DINOSAUR_FINDS.map((each) => each.lineage))).toEqual(
      new Set([...keyed].filter((lineage) => lineage !== 'birds')),
    );
  });

  it('puts every find on a row the figure has, none on the birds’ or Ornithoscelida’s', () => {
    const rows = new Set<string>(ROWS.map((row) => row.id));
    for (const each of DINOSAUR_FINDS) {
      expect(rows.has(each.row), each.id).toBe(true);
      expect(['birds', 'ornithoscelida', 'saurischians']).not.toContain(each.row);
    }
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of DINOSAUR_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toContain(`${String(ma)} Ma here`);
    }
  });

  it('keeps the rulings on the key: the argued early forms in key 1, Buriolestes and Saturnalia sauropodomorphs, Tanis outside the lineages', () => {
    for (const id of [
      'eoraptor',
      'eodromaeus',
      'herrerasaurus',
      'gnathovorax',
      'pisanosaurus',
      'nyasasaurus',
      'asilisaurus',
      'silesaurus-coprolite',
    ]) {
      expect(find(id).lineage, id).toBe('early');
    }
    for (const id of ['buriolestes', 'saturnalia']) {
      expect(find(id).lineage, id).toBe('sauropodomorphs');
    }
    expect(find('hell-creek-last-horn').lineage).toBe('ornithischians');
    for (const id of ['tanis-spring', 'tanis-event-deposit']) {
      expect(find(id).lineage, id).toBe('end');
    }
    expect(find('tanis-event-deposit').standing).toBe('claim');
    expect(DINOSAUR_FINDS.filter((each) => each.traces === true).map((each) => each.id)).toEqual([
      'prorotodactylus-tracks',
      'carnian-pluvial-tracks',
      'silesaurus-coprolite',
      'courtedoux-sauropod-trackways',
    ]);
    expect(find('psittacosaurus').elsewhere).toContain('Feathered animals');
  });

  it('applies the second check and the rulings: the counts, the horizons, the numbers, the hedges', () => {
    const ischigualasto = allText('ischigualasto-fauna');
    expect(ischigualasto).toContain('nearly 800');
    expect(ischigualasto).toContain('848');
    expect(ischigualasto).toContain('approximately 2000');
    expect(allText('eodromaeus')).toContain('Valle de la Luna Member');
    expect(allText('eodromaeus')).toContain('“Cancha de Bochas Member”');
    expect(ALL_TEXT).not.toMatch(/same beds/);
    expect(allText('maiasaura-nestlings')).toContain('22405 is used here');
    expect(allText('hell-creek-last-horn')).toContain('13 cm');
    expect(allText('hell-creek-last-horn')).not.toContain('15 cm');
    expect(allText('borealopelta')).toContain('Early Albian');
    expect(allText('borealopelta')).toContain('Aptian');
    expect(allText('borealopelta')).toContain('56.980° N, 111.355° W');
    expect(allText('pisanosaurus')).toContain('suggests that Pisanosaurus');
    expect(allText('dreadnoughtus')).toContain('non-lithostrotian titanosaur');
    expect(allText('psittacosaurus')).toContain('chin and jugal bosses');
    expect(allText('carnian-pluvial-tracks')).toContain('but we note that the link is plausible');
    expect(disputeText('spinosaurus-water')).toContain('subaqueous foraging behavior');
    expect(disputeText('decline')).toContain('We suggest that');
    expect(disputeText('nyasasaurus')).toContain('may not belong with the holotype humerus');
    expect(disputeText('rise')).toContain('consistent with at least two explanations');
  });

  it('keeps Tanis to its rulings: no dinosaur described, the 2021 paper named with its Editor’s Note and none of its data used', () => {
    expect(allText('tanis-event-deposit')).toContain('It describes no dinosaur fossil');
    for (const each of DINOSAUR_FINDS) {
      for (const claim of claimsOf(each)) {
        if (claim.sources.includes('depalma2021')) {
          expect(claim.text, each.id).toMatch(/Editor’s Note|depalma2021\)\)/);
        }
      }
    }
    expect(allText('tanis-event-deposit')).toContain('None of its data is used here');
    expect(disputeText('tanis')).toContain('none of its data is used');
    expect(ALL_TEXT).not.toMatch(/Montana[^.]*Tanis|Tanis[^.]*Montana/);
  });

  it('leaves out what the rulings dropped: Giganotosaurus, Kundrát’s embryo as a find, the Buriolestes photographs', () => {
    expect(DINOSAUR_FINDS.map((each) => each.id).join(' ')).not.toMatch(/giganotosaurus/);
    expect(UNREAD.text).toContain('so Giganotosaurus is not a find');
    expect(allText('auca-mahuevo')).toContain('is not part of this find');
    expect(ALL_TEXT).not.toMatch(/12 unambiguous|11 unambiguous/);
  });

  it('cites the 2008 superiority study only as against superiority, never as evidence of competition', () => {
    for (const claim of ALL_CLAIMS.filter((each) => each.sources.includes('brusatte2008'))) {
      expect(claim.text).not.toMatch(/out-?compet/i);
      expect(claim.text).toMatch(/luck|contingency/);
    }
  });

  it('quotes each side’s own words on its support, Baron’s “well supported” among them, and names both co-authorships of the Spinosaurus papers', () => {
    const tree = disputeText('ornithoscelida');
    expect(tree).toContain('well supported, with Bremer support of 4');
    expect(tree).toContain('not particularly well supported');
    expect(tree).toContain('generally low');
    expect(tree).toContain('very weak support');
    expect(tree).toContain('parry2017Correction');
    expect(ALL_TEXT).not.toMatch(/every side agrees/i);
    const authors = disputeText('spinosaurus-water');
    expect(authors).toContain('Fabbri, who led the bone-density study, was a co-author');
    expect(authors).toContain('is the last author of the 2024 critique');
  });

  it('shows the fourteen disputes both ways', () => {
    expect(DISPUTES.map((each) => each.id)).toEqual([
      'ornithoscelida',
      'silesaurids',
      'herrerasaurids',
      'nyasasaurus',
      'eoraptor',
      'pisanosaurus',
      'rise',
      'decline',
      'spinosaurus-water',
      'spinosaurus-size',
      'nanotyrannus',
      'torosaurus',
      'giant-masses',
      'tanis',
    ]);
    for (const each of DISPUTES) expect(each.claims.length, each.id).toBeGreaterThan(1);
    expect(disputeText('rise')).toContain('two mass extinction events—and some good luck');
  });

  it('names the unread papers only as unread, linked by DOI: each one said not read somewhere', () => {
    const doi = /\]\(doi:([^)]+)\)/g;
    const saidUnread = new Set(
      ALL_CLAIMS.filter((claim) =>
        /could not be read|was not read|^Not read in full/.test(claim.text),
      ).flatMap((claim) => [...claim.text.matchAll(doi)].map((match) => match[1])),
    );
    const linked = ALL_CLAIMS.flatMap((claim) =>
      [...claim.text.matchAll(doi)].map((match) => match[1]),
    );
    expect(linked.length).toBeGreaterThan(0);
    for (const each of linked) expect(saidUnread, each).toContain(each);
    expect(UNREAD.text).toContain('10.1038/s41586-025-09801-6');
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
