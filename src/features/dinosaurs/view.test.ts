import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { DINOSAUR_FIGURES } from './figures';
import { DINOSAUR_FINDS, type DinosaurId, type Lineage } from './finds';
import { lineageLine, lineageName } from './lineage';
import { rowName, type RowId } from './rows';
import { dinosaurMarks, dinosaursOn, dinosaursText, findCard, findClass } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'dinosaurs', true), ma: 230 };

const find = (id: string) => {
  const found = DINOSAUR_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the dinosaurs’ view (#1767)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(dinosaursOn(on)).toBe(true);
    expect(dinosaursOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(dinosaursOn({ ...on, layers: off.layers })).toBe(false);
    expect(dinosaursOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them', () => {
    expect(dinosaurMarks(DATA, 150).map((mark) => mark.find.id)).toEqual([
      'courtedoux-sauropod-trackways',
      'brachiosaurus-altithorax',
    ]);
    expect(dinosaurMarks(DATA, 66)).toHaveLength(7);
    expect(dinosaurMarks(DATA, 40)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(dinosaursText(dinosaurMarks(DATA, 113))).toBe('Borealopelta, the armoured “mummy”');
    expect(dinosaursText([])).toBe('No find of the dinosaurs near this moment.');
    expect(dinosaursText(dinosaurMarks(DATA, 150))).toBe('2 finds of the dinosaurs');
  });

  it('colours each find by its lineage, and dashes one whose place or claim is argued', () => {
    expect(findClass(find('patagotitan'))).toBe('is-lineage-sauropodomorphs');
    expect(findClass(find('nyasasaurus'))).toBe('is-lineage-early is-disputed');
    expect(findClass(find('tanis-event-deposit'))).toBe('is-lineage-end is-disputed');
    expect(lineageLine(find('eoraptor'))).toBe(
      'Early dinosaurs and close kin; its place on the tree is argued',
    );
    expect(lineageLine(find('spinosaurus-kem-kem'))).toBe(
      'Theropods, non-avian; what it is claimed to show is argued',
    );
    expect(lineageLine(find('courtedoux-sauropod-trackways'))).toBe(
      'Sauropodomorphs; traces: their maker is inferred, not known',
    );
    expect(lineageName('nope' as Lineage)).toBe('nope');
    expect(rowName('ornithoscelida')).toBe('Ornithoscelida, proposed in 2017');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card: the animal, its lineage, its branch, when, what, size, argued, notices, not read and place, with its papers', () => {
    const card = findCard(DATA, 'maiasaura-nestlings');
    expect(card?.title).toBe('Maiasaura’s nestlings');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Animal',
      'Lineage',
      'Branch',
      'When',
      'What',
      'Size',
      'Argued',
      'Notices',
      'Not read',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('77.9 Ma here');
    expect(card?.links).toContainEqual({
      label: 'Prieto-Marquez & Guenther 2018',
      href: 'https://doi.org/10.7717/peerj.4734',
    });
  });

  it('says where else a find is told, and where a place is from', () => {
    const psittacosaurus = findCard(DATA, 'psittacosaurus');
    expect(psittacosaurus?.facts.find(([label]) => label === 'Also told')?.[1]).toContain(
      'Feathered animals',
    );
    expect(psittacosaurus?.facts.at(-1)?.[1]).toMatch(/^western Liaoning, China\. /);
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'eoraptor', 230)).not.toBeNull();
    expect(findCard(DATA, 'eoraptor', 150)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on the dinosaurs’ cards (#1767)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: DinosaurId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, DINOSAUR_FIGURES[id], '/');
  };

  it('shows a crop from an open paper, a Commons photo, or links a figure, or says why there is none', () => {
    const gnathovorax = pictured('gnathovorax');
    expect(gnathovorax?.image?.src).toMatch(/pictures\/finds\/dinosaurs\/gnathovorax\.webp$/);
    expect(gnathovorax?.image?.credit).toMatch(/^Fig\. 2A, Pacheco et al\. 2019, CC BY 4\.0/);
    expect(pictured('tyrannosaurus-hell-creek-juveniles')?.image?.credit).toContain('CC BY-NC 4.0');
    expect(pictured('lessemsaurus-ingentia')?.image?.src).toMatch(
      /^https:\/\/(upload|thumb)\.wikimedia\.org\//,
    );
    const horn = pictured('hell-creek-last-horn');
    expect(horn?.image).toBeUndefined();
    expect(horn?.links[0]?.label).toMatch(/^Fig\. 1 in Lyson/);
    expect(pictured('eoraptor')?.image).toBeUndefined();
  });

  it('says a render, a thin section or an unclear photo is one, and never uses the files ruled out', () => {
    const shows = (id: DinosaurId): string => {
      const figure = DINOSAUR_FIGURES[id];
      return 'shows' in figure ? figure.shows : '';
    };
    expect(shows('saturnalia')).toMatch(/^A CT rendering, not a photograph/);
    expect(shows('silesaurus-coprolite')).toMatch(/^A render from synchrotron scans/);
    expect(shows('tyrannosaurus-hell-creek-juveniles')).toContain('not the whole bone');
    expect(shows('triceratops-hell-creek')).toContain('the original or a cast');
    for (const figure of Object.values(DINOSAUR_FIGURES)) {
      if ('commons' in figure) {
        expect(figure.commons).not.toMatch(
          /Buriolestes|Foto do bloco|cast|replica|FMNH PR 2081|Sue|Asilisaurus|Teleocrater|Eoraptor|Eodromaeus|Herrerasaurus|Pisanosaurus|Lessemsaurus|Fémur|AMNHTitanosaur|Auca Mahuevo|Integumento|Jane/i,
        );
      }
    }
  });
});
