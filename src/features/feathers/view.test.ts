import { describe, expect, it } from 'vitest';

import { withFigure } from '../findFigures';
import { FEATHER_FIGURES } from './figures';
import sites from '../../../public/data/feathers.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseLife } from '../../data/lifeStories';
import { pickedLife } from '../life/pick';
import { FEATHER_FINDS } from './finds';
import {
  BIRDS_STORY,
  nearFindCard,
  featherCard,
  featherMarks,
  featherMoments,
  feathersOn,
  feathersText,
  pickedMark,
} from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'feathers', true), ma: 125 };

function find(id: string) {
  const found = FEATHER_FINDS.find((each) => each.id === id);
  const site = DATA.sites.find((each) => each.id === id);
  if (found === undefined || site === undefined) throw new Error(`no ${id}`);
  return { found, site };
}

describe('the feathered animals’ view', () => {
  it('offers the photograph and museum cast only for the Berlin specimen', () => {
    for (const found of FEATHER_FINDS) {
      const site = DATA.sites.find((each) => each.id === found.id);
      if (site === undefined) throw new Error(`no site for ${found.id}`);
      const card = featherCard(found, site);
      expect(card.model !== undefined).toBe(found.id === 'archaeopteryx-berlin');
    }
  });
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(feathersOn(on)).toBe(true);
    expect(feathersOn({ ...on, layers: off.layers })).toBe(false);
    expect(feathersOn({ ...on, ma: null })).toBe(false);
    expect(feathersOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(feathersOn({ ...on, mode: 'sky' })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them', () => {
    expect(featherMarks(DATA, 150).map((mark) => mark.find.id)).toEqual([
      'sciurumimus',
      'archaeopteryx-feather',
      'archaeopteryx-berlin',
    ]);
    const [painten] = featherMarks(DATA, 150);
    // Bavaria lay further south then, about 41°N.
    expect(painten?.point.latitude).toBeGreaterThan(39);
    expect(painten?.point.latitude).toBeLessThan(43);
    expect(featherMarks(DATA, 200)).toEqual([]);
    expect(featherMarks(DATA, 30)).toEqual([]);
  });

  it('skips a find the plate model has no place for: the amber', () => {
    expect(featherMarks(DATA, 98.8)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(feathersText(featherMarks(DATA, 150))).toBe('3 feathered finds');
    expect(feathersText(featherMarks(DATA, 66))).toBe('Nomingia gobiensis');
    expect(feathersText([])).toBe('No feathered find near this moment.');
  });

  it('eases play near each find’s age, each once, oldest first', () => {
    const moments = featherMoments(DATA);
    expect(moments[0]).toBe(167.2);
    expect(moments.at(-1)).toBe(13.5);
    expect(new Set(moments).size).toBe(moments.length);
  });

  it('opens a find’s card with its branch, specimen, age, feathers and place, each with its papers', () => {
    const { found, site } = find('caihong');
    // As the kit shows it, with its picture (#1689).
    const card = withFigure(featherCard(found, site), FEATHER_FIGURES.caihong, '/');
    expect(card.title).toBe('Caihong juji');
    expect(card.facts.map(([label]) => label)).toEqual([
      // What it shows leads its story in the corner.
      'Feathers',
      'Branch',
      'Specimen',
      'When',
      'Colour',
      'Place',
    ]);
    expect(card.facts[0]?.[1]).toMatch(/^Asymmetric vanes \(stage V\)\. “Anterior/);
    expect(card.facts.at(-1)).toEqual(['Place', 'Gangou, Qinglong, Hebei, China']);
    expect(card.links.map((link) => link.label)).toEqual([
      'The picture on Wikimedia Commons',
      expect.any(String),
    ]);
    expect(card.links[1]).toEqual({
      label: 'Hu et al. 2018',
      href: 'https://doi.org/10.1038/s41467-017-02515-y',
    });
    // Its picture: the holotype's feathers, from its paper, on Wikimedia Commons (#1686).
    expect(card.image?.src).toMatch(
      /^https:\/\/(upload|thumb)\.wikimedia\.org\/.+Caihong_feathers/,
    );
    expect(card.image?.alt).toMatch(/PMoL-B00175/);
    expect(card.image?.credit).toMatch(/, CC BY 4\.0, via Wikimedia Commons$/);
  });

  it('shows a panel cropped from an open paper, and links a closed paper’s figure (#1686)', () => {
    const amber = find('amber-wings');
    const card = withFigure(
      featherCard(amber.found, amber.site),
      FEATHER_FIGURES['amber-wings'],
      '/',
    );
    expect(card.image?.src).toMatch(/pictures\/finds\/feathers\/amber-wings\.webp$/);
    expect(card.image?.credit).toMatch(/^Fig\. 2a, Xing et al\. 2016, CC BY 4\.0; cropped$/);
    const changyuraptor = find('changyuraptor');
    const closed = withFigure(
      featherCard(changyuraptor.found, changyuraptor.site),
      FEATHER_FIGURES.changyuraptor,
      '/',
    );
    expect(closed.image).toBeUndefined();
    expect(closed.links[0]).toEqual({
      label: 'Fig. 2 in Han et al. 2014',
      href: 'https://doi.org/10.1038/ncomms5382',
    });
    expect(closed.links.filter((link) => link.href === closed.links[0]?.href)).toHaveLength(1);
  });

  it('gives what is argued, where the place comes from, and the amber’s ethics', () => {
    const amber = find('amber-wings');
    const card = featherCard(amber.found, amber.site);
    const labels = card.facts.map(([label]) => label);
    expect(labels).toContain('Colour');
    expect(labels.at(-1)).toBe('Ethics');
    expect(card.facts.find(([label]) => label === 'Place')?.[1]).toMatch(
      /^Hukawng Valley, Kachin, Myanmar\. Placed at/,
    );
    expect(card.links.length).toBeGreaterThan(3);
    const kulinda = find('kulindadromeus');
    expect(featherCard(kulinda.found, kulinda.site).facts.map(([label]) => label)).toContain(
      'Argued',
    );
  });

  it('names the Gobi in a Gobi find’s place', () => {
    for (const id of ['shuvuuia', 'citipati', 'nomingia']) {
      const { found, site } = find(id);
      expect(featherCard(found, site).facts.find(([label]) => label === 'Place')?.[1]).toContain(
        'Gobi',
      );
    }
  });

  it('finds a shown mark by its key, and no other', () => {
    const marks = featherMarks(DATA, 150);
    expect(pickedMark(marks, 'sciurumimus')?.site.name).toBe('Painten, Bavaria, Germany');
    expect(pickedMark(marks, 'caihong')).toBeUndefined();
  });
});

describe('the hand-over to the living birds (#1575)', () => {
  it('opens the birds’ story at their file’s root, Avialae, as search does', () => {
    const birds = parseLife(
      JSON.parse(
        readFileSync(
          join(import.meta.dirname, '../../../public/data/life-stories/birds.json'),
          'utf8',
        ),
      ),
    );
    const root = birds.nodes.find((node) => node.parent === -1);
    expect(root?.name).toBe('Avialae');
    expect(pickedLife(BIRDS_STORY.pick ?? '')).toEqual({
      group: 'birds',
      pbdb: root?.pbdb,
      focus: null,
    });
    expect(BIRDS_STORY.view).toBe(`life=birds:${String(root?.pbdb)}`);
  });
});

describe('a find’s card near a moment', () => {
  it('opens within the file’s reach of when it lived, marked or not, and not further', () => {
    expect(nearFindCard(DATA, 'amber-wings', 98.8)?.title).toBe(
      'Two enantiornithine wings in amber',
    );
    expect(nearFindCard(DATA, 'amber-wings', 120)).toBeNull();
    expect(nearFindCard(DATA, 'no-such-find', 98.8)).toBeNull();
  });
});
