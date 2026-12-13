import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flight.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { FLIGHT_FIGURES } from './figures';
import { FLIGHT_FINDS, type FlightId, type WingStage } from './finds';
import { rowName, type RowId } from './rows';
import { stageName, wingStageName } from './stages';
import { findCard, findClass, flightMarks, flightOn, flightText } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'flight', true), ma: 150 };

const find = (id: string) => {
  const found = FLIGHT_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('Flight, four times’ view (#1763)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(flightOn(on)).toBe(true);
    expect(flightOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(flightOn({ ...on, layers: off.layers })).toBe(false);
    expect(flightOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them, and not the amber, which has no place then', () => {
    expect(flightMarks(DATA, 150).map((mark) => mark.find.id)).toEqual([
      'ambopteryx',
      'archaeopteryx-flight',
      'rhamphorhynchus-dark-wing',
      'crayssac-landing-trackway',
    ]);
    expect(flightMarks(DATA, 52)).toHaveLength(5);
    expect(flightMarks(DATA, 100)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(flightText(flightMarks(DATA, 408))).toBe(
      'Rhyniognatha, the argued “oldest flying insect”',
    );
    expect(flightText([])).toBe('No find of Flight, four times near this moment.');
    expect(flightText(flightMarks(DATA, 150))).toBe('4 finds of Flight, four times');
  });

  it('colours each find by its wing, and flags a wing by lineage only and a glider', () => {
    expect(findClass(find('icaronycteris-gunnelli'))).toBe('is-stage-hand');
    expect(findClass(find('rhyniognatha-hirsti'))).toBe('is-stage-not-flier');
    expect(wingStageName(find('meganeura-monyi'))).toBe('Body-wall outgrowth (insects)');
    expect(wingStageName(find('srokalarva-berthei'))).toBe(
      'Body-wall outgrowth (insects), by its lineage only: the specimen has no wing',
    );
    expect(wingStageName(find('yi-qi'))).toBe(
      'Skin on a rod of bone (Yi, Ambopteryx: gliders, a dead end), a glider, no powered flight',
    );
    expect(stageName('nope' as WingStage)).toBe('nope');
    expect(rowName('scansoriopterygids')).toBe('Yi and Ambopteryx: a dead end');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card: the animal, its wing, whether it flew, its row, when, what, size, argued and place, with its papers', () => {
    const card = findCard(DATA, 'yi-qi');
    expect(card?.title).toBe('Yi qi, a dinosaur with bat-like wings');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Animal',
      'Wing',
      'Flew',
      'Row',
      'When',
      'What',
      'Size',
      'Argued',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('160.05 Ma here');
    expect(card?.links).toContainEqual({
      label: 'Dececchi et al. 2020',
      href: 'https://doi.org/10.1016/j.isci.2020.101574',
    });
  });

  it('says what could not be read, the amber’s ethics, where else a bird is told, and where a place is from', () => {
    const prosphex = findCard(DATA, 'prosphex-anthophilos');
    expect(prosphex?.facts.find(([label]) => label === 'Amber')?.[1]).toContain(
      'acquired by the AMNH from Burmese amber dealers',
    );
    expect(prosphex?.facts.at(-1)?.[1]).toContain('The plate model has no place for it');
    const microraptor = findCard(DATA, 'microraptor');
    expect(microraptor?.facts.find(([label]) => label === 'Also told')?.[1]).toContain(
      'Feathered animals',
    );
    expect(
      findCard(DATA, 'onychonycteris-finneyi')?.facts.find(([label]) => label === 'Not read')?.[1],
    ).toContain('could not be read');
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'meganeura-monyi', 300)).not.toBeNull();
    expect(findCard(DATA, 'meganeura-monyi', 150)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on Flight, four times’ cards (#1763)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: FlightId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, FLIGHT_FIGURES[id], '/');
  };

  it('shows a crop from an open paper, a Commons photo, or links a figure', () => {
    const yi = pictured('yi-qi');
    expect(yi?.image?.src).toMatch(/pictures\/finds\/flight\/yi-qi\.webp$/);
    expect(yi?.image?.credit).toMatch(/^Fig\. 4A, Dececchi et al\. 2020, CC BY 4\.0/);
    expect(pictured('meganeura-monyi')?.image?.src).toMatch(
      /^https:\/\/(upload|thumb)\.wikimedia\.org\//,
    );
    const alcione = pictured('alcione-elainus');
    expect(alcione?.image).toBeUndefined();
    expect(alcione?.links[0]?.label).toMatch(/^Fig\. 6 in Longrich/);
    expect(pictured('vielasia-sigei')?.image?.credit).toContain('CC BY-NC 4.0');
  });

  it('says a cast, another specimen, a render or an unclear photo is one, and never uses the files ruled out', () => {
    const shows = (id: FlightId): string => {
      const figure = FLIGHT_FIGURES[id];
      return 'shows' in figure ? figure.shows : '';
    };
    expect(shows('quetzalcoatlus-giants-launch')).toMatch(/^A cast, not the fossil/);
    expect(shows('rhamphorhynchus-dark-wing')).toMatch(/^Another Rhamphorhynchus/);
    expect(shows('icaronycteris-index')).toMatch(/^Another Icaronycteris/);
    expect(shows('vielasia-sigei')).toContain('CT renders, not photographs');
    expect(shows('onychonycteris-finneyi')).toContain('nor whether it is the original or a cast');
    expect(shows('ambopteryx')).toContain('the original or a replica');
    for (const figure of Object.values(FLIGHT_FIGURES)) {
      if ('commons' in figure) {
        expect(figure.commons).not.toMatch(
          /Toulouse|Darwinopterus egg|Ixalerpeton models|^Icaronycteris index\.jpg|gunnelli 02|Naturkundemuseum Berlin|Yi qi fossil|Sharovipteryx/,
        );
      }
    }
  });
});
