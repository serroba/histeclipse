import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { SYNAPSID_FIGURES } from './figures';
import { SYNAPSID_FINDS, type JawStage, type SynapsidId } from './finds';
import { rowName, type RowId } from './rows';
import { jawStageName, stageName } from './stages';
import { findCard, findClass, synapsidMarks, synapsidsOn, synapsidsText } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'synapsids', true), ma: 200 };

const find = (id: string) => {
  const found = SYNAPSID_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('The road to mammals’ view (#1759)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(synapsidsOn(on)).toBe(true);
    expect(synapsidsOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(synapsidsOn({ ...on, deepScale: 'ice' })).toBe(false);
    expect(synapsidsOn({ ...on, layers: off.layers })).toBe(false);
    expect(synapsidsOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them', () => {
    expect(synapsidMarks(DATA, 200).map((mark) => mark.find.id)).toEqual([
      'morganucodon',
      'kuehneotherium',
      'hadrocodium',
    ]);
    expect(synapsidMarks(DATA, 311).map((mark) => mark.find.id)).toEqual(
      expect.arrayContaining(['archaeothyris-florensis', 'echinerpeton-intermedium']),
    );
    expect(synapsidMarks(DATA, 140)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(synapsidsText(synapsidMarks(DATA, 160.2))).toBe('Arboroharamiya, a haramiyidan');
    expect(synapsidsText([])).toBe('No find of the road to mammals near this moment.');
    expect(synapsidsText(synapsidMarks(DATA, 200))).toBe('3 finds of the road to mammals');
  });

  it('colours each find by its jaw stage, and says stated, inferred or unknown', () => {
    expect(findClass(find('morganucodon'))).toBe('is-stage-double');
    expect(findClass(find('teinolophos'))).toBe('is-stage-unknown');
    expect(jawStageName(find('eocasea-martini'))).toBe('Reptile-like joint, stated');
    expect(jawStageName(find('arboroharamiya'))).toBe('A free middle ear, inferred');
    expect(jawStageName(find('euchambersia-venom'))).toBe('Unknown');
    expect(stageName('nope' as JawStage)).toBe('nope');
    expect(rowName('varanopids')).toBe('Varanopids: synapsids or reptiles?');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card: the animal, its jaw and ear, its branch, when, what, size, argued and place, with its papers', () => {
    const card = findCard(DATA, 'morganucodon');
    expect(card?.title).toBe('Morganucodon in the Welsh fissures');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Animal',
      'Jaw and ear',
      'Branch',
      'When',
      'What',
      'Size',
      'Argued',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'Jaw and ear')?.[1]).toMatch(
      /^A double joint, stated\. “In addition to the apomorphic mammalian jaw joint/,
    );
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('200 Ma here');
    expect(card?.links).toContainEqual({
      label: 'Newham et al. 2020',
      href: 'https://doi.org/10.1038/s41467-020-18898-4',
    });
  });

  it('says what could not be read, and where a place is from', () => {
    const liaoconodon = findCard(DATA, 'liaoconodon');
    expect(liaoconodon?.facts.find(([label]) => label === 'Not read')?.[1]).toContain(
      'could not be read',
    );
    expect(liaoconodon?.facts.find(([label]) => label === 'Place')?.[1]).toContain(
      'Paleobiology Database',
    );
    expect(findCard(DATA, 'sinobaatar-pani')?.facts.at(-1)?.[1]).toContain('OpenStreetMap');
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'hadrocodium', 195)).not.toBeNull();
    expect(findCard(DATA, 'hadrocodium', 150)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on the road to mammals’ cards (#1759)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: SynapsidId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, SYNAPSID_FIGURES[id], '/');
  };

  it('shows a crop from an open paper, a Commons photo, or links a closed paper’s figure', () => {
    const embryo = pictured('lystrosaurus-embryo');
    expect(embryo?.image?.src).toMatch(/pictures\/finds\/synapsids\/lystrosaurus-embryo\.webp$/);
    expect(embryo?.image?.credit).toMatch(/^Fig\. 1a, Benoit, Fernandez & Botha 2026, CC BY 4\.0/);
    expect(pictured('liaoconodon')?.image?.src).toMatch(
      /^https:\/\/(upload|thumb)\.wikimedia\.org\//,
    );
    const kuehneotherium = pictured('kuehneotherium');
    expect(kuehneotherium?.image).toBeUndefined();
    expect(kuehneotherium?.links[0]?.label).toMatch(/^Extended Data Fig\. 3f–i in Gill /);
  });

  it('says another specimen, a cast or a render is one, and never crops a closed paper', () => {
    for (const id of [
      'echinerpeton-intermedium',
      'ophiacodon-fast-growth',
      'dimetrodon-teeth',
      'lystrosaurus-across-ptb',
      'morganucodon',
      'arboroharamiya',
    ] as const) {
      const figure = SYNAPSID_FIGURES[id];
      expect('shows' in figure && figure.shows, id).toMatch(/^Another/);
    }
    for (const id of ['anteosaurus-bp1-7074', 'euchambersia-venom', 'hadrocodium'] as const) {
      const figure = SYNAPSID_FIGURES[id];
      expect('shows' in figure && figure.shows, id).toMatch(/not photographs/);
    }
    const closed = [
      'reisz1971',
      'spindler2020',
      'amsonLaurin2011',
      'bonaparte2005',
      'gill2014',
      'rich2001',
      'brinkReisz2014',
    ];
    for (const figure of Object.values(SYNAPSID_FIGURES)) {
      if ('paper' in figure && closed.includes(figure.paper)) expect('crop' in figure).toBe(false);
      if ('commons' in figure)
        expect(figure.commons).not.toMatch(/Tetraceratops|Inostrancevia|Viatkogorgon/);
    }
  });
});
