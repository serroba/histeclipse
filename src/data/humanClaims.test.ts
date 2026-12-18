import { describe, expect, it } from 'vitest';

import claims from '../../public/data/humans/claims.json';
import pictures from '../../public/data/humans/pictures.json';
import { claimCard, humansAt, kaRange, loadHumanClaims, type HumanClaims } from './humanClaims';
import { loadPictures, pictureFor, type Pictures } from './pictures';
import { plainText } from '../util/citeMarkup';

const serve = (body: unknown) => (): Promise<Response> => Promise.resolve(Response.json(body));

async function load(): Promise<HumanClaims> {
  return loadHumanClaims('claims.json', serve(claims));
}

describe('the curated human claims', () => {
  it('load and check', async () => {
    const data = await load();
    expect(data.claims.length).toBeGreaterThan(10);
  });

  it('give every question at least two competing claims', async () => {
    const data = await load();
    for (const question of data.questions) {
      expect(data.claims.filter((claim) => claim.question === question.id).length).toBeGreaterThan(
        1,
      );
    }
  });

  it('name each claim once', async () => {
    const data = await load();
    const ids = data.claims.map((claim) => claim.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('refuse a date that runs backwards, or an unlisted question', async () => {
    const backwards = { ...claims, claims: [{ ...claims.claims[0], fromKa: 1, toKa: 2 }] };
    await expect(loadHumanClaims('x', serve(backwards))).rejects.toThrow();
    const unlisted = { ...claims, claims: [{ ...claims.claims[0], question: 'nowhere' }] };
    await expect(loadHumanClaims('x', serve(unlisted))).rejects.toThrow();
  });
});

describe('humansAt', () => {
  it('marks each find from its oldest date on, flagging disputed ones', async () => {
    const data = await load();
    const at60 = humansAt(data, 60);
    const madjedbebe = at60.sites.find((site) => site.id === 'madjedbebe');
    expect(madjedbebe?.label).toBe('Madjedbebe 59–71 ka');
    expect(madjedbebe?.disputed).toBe(true);
    expect(at60.sites.some((site) => site.id === 'clovis')).toBe(false);
    expect(humansAt(data, 100).sites.some((site) => site.id === 'madjedbebe')).toBe(false);
  });

  it('gives a question with every competing claim, once one is reached', async () => {
    const data = await load();
    const australia = humansAt(data, 60).questions.find((q) => q.title.includes('Australia'));
    expect(australia?.claims.map(({ citation, doi }) => ({ citation, doi }))).toEqual([
      { citation: 'Clarkson et al. 2017, Nature', doi: '10.1038/nature22968' },
      { citation: 'O’Connell et al. 2018, PNAS', doi: '10.1073/pnas.1808385115' },
    ]);
    expect(australia?.claims.map((claim) => claim.reached)).toEqual([true, false]);
    expect(humansAt(data, 80).questions.some((q) => q.title.includes('Australia'))).toBe(false);
  });

  it('lists placeless claims without rivals once reached', async () => {
    const data = await load();
    const end = data.claims.find((claim) => claim.id === 'neanderthal-end');
    if (end === undefined) throw new Error('no claim');
    const one = { ...data, claims: [{ ...end, question: undefined }] };
    expect(humansAt(one, 30).others.map(({ citation, doi }) => ({ citation, doi }))).toEqual([
      { citation: 'Higham et al. 2014, Nature', doi: '10.1038/nature13621' },
    ]);
    expect(humansAt(one, 50).others).toEqual([]);
  });

  it('puts the end of the Neanderthals among its rival claims', async () => {
    const extinction = humansAt(await load(), 30).questions.find((q) =>
      q.title.includes('Neanderthals die out'),
    );
    expect(extinction?.claims.map(({ citation, doi }) => ({ citation, doi }))).toContainEqual({
      citation: 'Higham et al. 2014, Nature',
      doi: '10.1038/nature13621',
    });
  });
});

describe('undated finds (#1047)', () => {
  it('shows a find not directly dated while its species is attested, so labelled, and its card says so', async () => {
    const data = await load();
    const undated = data.claims.find((claim) => claim.id === 'forbes-quarry');
    expect(undated?.fromKa).toBeNull();
    const marked = (ka: number) =>
      humansAt(data, ka).sites.find((site) => site.id === 'forbes-quarry');
    expect(marked(60)?.label).toBe(`${undated?.place?.name ?? ''} undated`);
    // Not before the oldest dated Neanderthal find, nor after the youngest.
    expect(marked(5)).toBeUndefined();
    expect(new Map(claimCard(data, 'forbes-quarry', null)?.facts).get('When')).toMatch(
      /^Not directly dated/,
    );
  });

  it('shows an undated find of a species with no dated find only at today', async () => {
    const data = await load();
    const [first] = data.claims;
    if (first === undefined) throw new Error('no claim');
    const lone = {
      ...data,
      claims: [{ ...first, species: 'longi' as const, fromKa: null, toKa: null }],
    };
    expect(humansAt(lone, 0).sites).toHaveLength(1);
    expect(humansAt(lone, 1).sites).toHaveLength(0);
  });

  it('refuses a date half given', async () => {
    const [first] = claims.claims;
    if (first === undefined) throw new Error('no claim');
    const half = { ...claims, claims: [{ ...first, fromKa: 50, toKa: null }] };
    await expect(loadHumanClaims('x', serve(half))).rejects.toThrow();
  });
});

describe('kaRange', () => {
  it('reads as one date or a range, youngest first', () => {
    expect(kaRange(233, 233)).toBe('233 ka');
    expect(kaRange(13.05, 12.75)).toBe('12.75–13.05 ka');
  });

  it('reads a million years and more in millions', () => {
    expect(kaRange(1850, 1800)).toBe('1.8–1.85 Ma');
    expect(kaRange(2800, 2800)).toBe('2.8 Ma');
  });
});

describe('a species’ finds on the map', () => {
  it('stay while it is still found, and leave once its youngest date has passed', async () => {
    const data = await load();
    const marked = (ka: number) => new Set(humansAt(data, ka).sites.map((site) => site.species));
    expect(marked(1700).has('erectus')).toBe(true);
    expect(marked(60).has('erectus')).toBe(false);
    expect(marked(60).has('early-homo')).toBe(false);
    // Our own species stays to today.
    expect(marked(0).has('sapiens')).toBe(true);
  });
});

const fewPictures: Pictures = {
  schemaVersion: 1,
  credit: 'Wikipedia and Wikimedia Commons',
  made: '2026-11-04',
  pictures: {
    'Jebel Irhoud': {
      page: 'https://en.wikipedia.org/wiki/Jebel_Irhoud',
      image: {
        src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/H.jpg/320px-H.jpg',
        width: 320,
        height: 240,
        artist: 'Shannon McPherron',
        licence: 'CC BY-SA 2.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
        filePage: 'https://commons.wikimedia.org/wiki/File:H.jpg',
      },
    },
    'Apidima Cave': { page: 'https://en.wikipedia.org/wiki/Apidima_Cave', image: null },
  },
};

describe('claimCard', () => {
  it('gives a find its claim, source, picture with credit, and Wikipedia', async () => {
    const card = claimCard(await load(), 'jebel-irhoud', fewPictures);
    expect(card?.title).toBe('Jebel Irhoud');
    expect(card?.facts.slice(0, 4)).toEqual([
      ['Who', 'Homo sapiens'],
      ['Where', 'Morocco'],
      ['When', '281–349 ka (thousands of years ago)'],
      ['Claim', 'The oldest known fossils of our species, about 315,000 years old.'],
    ]);
    const labels = card?.facts.map(([label]) => label) ?? [];
    expect(labels).toEqual(
      expect.arrayContaining(['Found', 'Dated by', 'Discovered', 'Why it matters', 'Source']),
    );
    expect(card?.links[0]).toEqual({
      label: 'Hublin et al. 2017, Nature',
      href: 'https://doi.org/10.1038/nature22336',
    });
    expect(card?.links.slice(-2)).toEqual([
      { label: 'Wikipedia', href: 'https://en.wikipedia.org/wiki/Jebel_Irhoud' },
      {
        label: 'The picture and its licence',
        href: 'https://commons.wikimedia.org/wiki/File:H.jpg',
      },
    ]);
    expect(card?.image).toEqual({
      page: 'https://commons.wikimedia.org/wiki/File:H.jpg',
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/H.jpg/320px-H.jpg',
      alt: 'Jebel Irhoud',
      credit: 'Picture: Shannon McPherron, CC BY-SA 2.0, via Wikimedia Commons.',
    });
  });

  it('weighs a find by the other studies of it, each with its stance, kind and paper', async () => {
    const data = await load();
    const card = claimCard(data, 'sima-de-los-huesos', null);
    const facts = new Map(card?.facts.map(([label, text]) => [label, text]));
    expect(facts.get('Other studies')).toMatch(
      /^\d+ stud(y|ies) supports? it; 1 study challenges it\.$/,
    );
    // Its paper is named as it reads, and links to its DOI (#1644).
    const challenge = facts.get('Challenges (dating)') ?? '';
    expect(plainText(challenge)).toMatch(/\(Bischoff et al\. 2007, .+\)$/);
    expect(challenge).toContain('(doi:10.1016/j.jas.2006.08.003)');
    expect(card?.links).toContainEqual({
      label: 'Meyer et al. 2016, Nature',
      href: 'https://doi.org/10.1038/nature17405',
    });
    // A find no other study has weighed says so.
    expect(new Map(claimCard(data, 'mandrin', null)?.facts).get('Other studies')).toMatch(
      /^None found yet beyond the paper that dates it/,
    );
  });

  it('gives nine finds in ten at least one other study, and says so of the rest', async () => {
    const data = await load();
    const without = data.claims.filter((claim) => (claim.evidence ?? []).length === 0);
    expect(without.length / data.claims.length).toBeLessThanOrEqual(0.1);
    for (const claim of without)
      expect(new Map(claimCard(data, claim.id, null)?.facts).get('Other studies')).toMatch(
        /^None found yet/,
      );
  });

  it('names a disputed find’s question and its rivals; a page without a picture is a link', async () => {
    const card = claimCard(await load(), 'apidima', fewPictures);
    expect(card?.image).toBeUndefined();
    expect(card?.links.at(-1)).toEqual({
      label: 'Wikipedia',
      href: 'https://en.wikipedia.org/wiki/Apidima_Cave',
    });
    expect(card?.note).toMatch(
      /^One answer to “When did our species first leave Africa\?” Others: .*Hershkovitz et al\. 2018, Science/,
    );
  });

  it('gives the other side of a dispute as a link, and other species it was read as', async () => {
    const data = await load();
    const card = claimCard(data, 'apidima', null);
    expect(card?.links).toEqual([
      { label: 'Harvati et al. 2019, Nature', href: 'https://doi.org/10.1038/s41586-019-1376-z' },
      {
        label: 'de Lumley et al. 2020, L’Anthropologie',
        href: 'https://doi.org/10.1016/j.anthro.2019.102743',
      },
      {
        label: 'Bartsiokas et al. 2017, Journal of Human Evolution',
        href: 'https://doi.org/10.1016/j.jhevol.2017.04.008',
      },
    ]);
    const read = {
      ...data,
      claims: data.claims.map((each) =>
        each.id === 'apidima'
          ? {
              ...each,
              alsoRead: [
                { species: 'neanderthal' as const, source: { citation: 'X 2020', doi: '10.1/x' } },
              ],
            }
          : each,
      ),
    };
    expect(claimCard(read, 'apidima', null)?.facts[0]).toEqual([
      'Who',
      'Homo sapiens; also read as Neanderthals (X 2020)',
    ]);
    expect(claimCard(read, 'apidima', null)?.links.map((link) => link.label)).toContain('X 2020');
  });

  it('leaves out who found it when that is not known', async () => {
    const card = claimCard(await load(), 'sahul-50', null);
    expect(card?.facts.map(([label]) => label)).not.toContain('Discovered');
  });

  it('has no picture or page before the pictures load, and no card for an unknown find', async () => {
    const data = await load();
    expect(claimCard(data, 'jebel-irhoud', null)?.links.map((link) => link.label)).not.toContain(
      'Wikipedia',
    );
    expect(claimCard(data, 'no-such-find', null)).toBeNull();
    expect(pictureFor(fewPictures, undefined, 'x')).toEqual({ links: [] });
    // A claim with no place is titled by what it says.
    expect(claimCard(data, 'neanderthal-end', null)?.title).toBe(
      'Neanderthals disappear from Europe about 39,000 to 41,000 years ago.',
    );
  });

  it('the real pictures file loads, with a picture for most finds', async () => {
    const real = await loadPictures('pictures.json', serve(pictures));
    const shown = Object.values(real.pictures).filter((entry) => entry.image !== null);
    expect(shown.length).toBeGreaterThan(10);
  });
});
