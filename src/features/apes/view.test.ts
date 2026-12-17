import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/apes.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { APE_FIGURES } from './figures';
import { APE_FINDS, type ApeId, type Walk } from './finds';
import { rowName, type RowId } from './rows';
import { apeMarks, apesOn, apesText, findCard, findClass } from './view';
import { walkLine, walkName } from './walks';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'apes', true), ma: 3.66 };

const find = (id: string) => {
  const found = APE_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the apes before Homo’s view (#1786)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(apesOn(on)).toBe(true);
    expect(apesOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(apesOn({ ...on, layers: off.layers })).toBe(false);
    expect(apesOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them', () => {
    expect(apeMarks(DATA, 17).map((mark) => mark.find.id)).toEqual(['danuvius-hammerschmiede']);
    expect(apeMarks(DATA, 3.66).map((mark) => mark.find.id)).toContain('laetoli-a');
    expect(apeMarks(DATA, 30)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(apesText(apeMarks(DATA, 17))).toBe('Danuvius, an ape outside the hominins');
    expect(apesText([])).toBe('No find of the apes before Homo near this moment.');
    expect(apesText(apeMarks(DATA, 3))).toMatch(/^\d+ finds of the apes before Homo$/);
  });

  it('colours each find by how it walked, and dashes one argued', () => {
    expect(findClass(find('lucy-hadar'))).toBe('is-walk-climbing');
    expect(findClass(find('laetoli-g'))).toBe('is-walk-ground');
    expect(findClass(find('orrorin-bar-1002'))).toBe('is-walk-argued is-disputed');
    expect(walkLine(find('laetoli-g'))).toBe(
      'Upright on the ground: read from footprints: heel, arch and toes, and how deep each pressed.',
    );
    expect(walkName('nope' as Walk)).toBe('nope');
    expect(rowName('afarensis')).toBe('A. afarensis: Lucy’s species');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card by its id, with how it walked, both readings, its branch, its place and its papers', () => {
    const card = findCard(DATA, 'tm266-femur-ulnae');
    expect(card?.title).toBe('The femur and ulnae of Toumaï’s locality');
    const facts = new Map(card?.facts);
    expect(facts.get('Walked')).toMatch(/^Argued, both readings shown: /);
    expect(facts.get('How')).toContain('habitual bipedality');
    expect(facts.get('Argued')).toContain('not habitually bipedal');
    expect(facts.get('Who argues')).toContain('one research group');
    expect(facts.get('Branch')).toBe('Sahelanthropus');
    expect(facts.get('Place')).toMatch(/^Toros-Menalla, locality TM 266, Djurab desert, Chad\. /);
    expect(card?.links.map((link) => link.label)).toEqual(
      expect.arrayContaining(['Daver et al. 2022', 'Macchiarelli et al. 2020']),
    );
    expect(findCard(DATA, 'nope')).toBeNull();
    expect(findCard(DATA, 'tm266-femur-ulnae', 20)).toBeNull();
    expect(findCard(DATA, 'tm266-femur-ulnae', 7)).not.toBeNull();
  });

  it('gives a card its optional facts only where the find has them', () => {
    const g = new Map(findCard(DATA, 'laetoli-g')?.facts);
    expect(g.has('Who argues')).toBe(false);
    expect(g.has('Not read')).toBe(true);
    const s = new Map(findCard(DATA, 'laetoli-s')?.facts);
    expect(s.has('Not read')).toBe(false);
  });

  it('puts each find’s picture on its card, as chosen: a crop, a Commons photo, or a link', () => {
    const card = (id: ApeId) => {
      const content = findCard(DATA, id);
      if (content === null) throw new Error(`no ${id}`);
      return withFigure(content, APE_FIGURES[id], '/');
    };
    expect(card('lucy-hadar').image?.src).toBe('/pictures/finds/apes/lucy.webp');
    expect(card('sediba-malapa').image?.credit).toMatch(/via Wikimedia Commons$/);
    expect(card('burtele-foot').image).toBeUndefined();
  });
});
