// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseLife, type LifeData, type LifeNode } from '../../data/lifeStories';
import { FEATHERS_STORY } from '../feathers';
import { FLOWERS_STORY } from '../flowers';
import { TREES_STORY } from '../trees';
import { TETRAPODS_STORY } from '../tetrapods';
import { SEA_RETURNS_STORY } from '../seaReturns';
import { FIRST_ANIMALS_STORY } from '../firstAnimals';
import { SYNAPSIDS_STORY } from '../synapsids';
import { FLIGHT_STORY } from '../flight';
import { FIRST_LIFE_STORY } from '../firstLife';
import { DINOSAURS_STORY } from '../dinosaurs';
import { REEFS_STORY } from '../reefs';
import { HORSES_STORY } from '../horses';
import { GRASSLANDS_STORY } from '../grasslands';
import { APES_STORY } from '../apes';
import type { FinderStory } from '../feature';
import { createLifeFinder, described, storyAsked } from './finder';
import { loadLifePictures, type LifePictures } from './lifePictures';
import type { Found } from './names';

const FOLDER = join(import.meta.dirname, '../../../public/data/life-stories');
const text = (name: string): string => readFileSync(join(FOLDER, `${name}.json`), 'utf8');
const mammals = parseLife(JSON.parse(text('mammals')));
const dinosaurs = parseLife(JSON.parse(text('dinosaurs')));
const pictures = await loadLifePictures('pictures.json', () =>
  Promise.resolve(new Response(text('pictures'))),
);

function named(data: LifeData, name: string): LifeNode {
  const node = data.nodes.find((each) => each.name === name);
  if (node === undefined) throw new Error(`no ${name}`);
  return node;
}

/** Let a load's promise, and what waits on it, settle. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function opened(
  load: () => Promise<readonly LifeData[]> = () => Promise.resolve([mammals, dinosaurs]),
  seen: () => LifePictures | null = () => pictures,
  list: readonly FinderStory[] = [],
) {
  const asked = vi.fn(load);
  const onPick = vi.fn<(found: Found, data: LifeData) => void>();
  const onStory = vi.fn<(story: FinderStory) => void>();
  const finder = createLifeFinder(asked, onPick, seen, { list, open: onStory });
  document.body.append(finder.button, finder.dialog);
  const { dialog } = finder;
  const input = dialog.querySelector('input') ?? document.createElement('input');
  const status = (): string | null | undefined =>
    dialog.querySelector('[role="status"]')?.textContent;
  const titles = (): (string | null)[] =>
    [...dialog.querySelectorAll('.famous-title')].map((each) => each.textContent);
  const type = (query: string): void => {
    input.value = query;
    input.dispatchEvent(new Event('input'));
  };
  const stories = (): (string | null)[] =>
    [...dialog.querySelectorAll('.life-stories:not([hidden]) .famous-title')].map(
      (each) => each.textContent,
    );
  return { finder, dialog, input, asked, onPick, onStory, status, titles, stories, type };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('what a found animal is, under its name', () => {
  const found = (data: LifeData, name: string, known = ''): Found => ({
    group: data.id,
    node: named(data, name),
    known,
  });

  it('is a kind in its lineage, living or extinct, with its own name when found by another', () => {
    expect(described(found(mammals, 'Panthera', 'lion'), mammals)).toBe(
      'Panthera, a kind (genus) · in Felinae · living',
    );
    expect(described(found(mammals, 'Panthera'), mammals)).toBe(
      'a kind (genus) · in Felinae · living',
    );
    expect(described(found(dinosaurs, 'Tyrannosaurus', 't. rex'), dinosaurs)).toBe(
      'Tyrannosaurus, a kind (genus) · in Tyrannosaurini · extinct',
    );
  });

  it('is a lineage by its rank, living if it is, and of the whole group at its root', () => {
    expect(described(found(mammals, 'Felidae', 'cats'), mammals)).toBe(
      'Felidae, a lineage (family) · in Feloidea · living',
    );
    expect(described(found(dinosaurs, 'Tyrannosauridae'), dinosaurs)).toBe(
      'a lineage (family) · in Tyrannosauroidea',
    );
    expect(described(found(mammals, 'Mammalia'), mammals)).toBe(
      'a lineage (class) · Mammals · living',
    );
  });
});

describe('finding an animal', () => {
  it('opens from its button, loads the groups once, and offers well-known animals meanwhile', async () => {
    const { finder, dialog, input, asked, status, titles } = opened();
    expect(finder.button.getAttribute('aria-label')).toBe('Life · Browse stories and animals');
    expect(dialog.open).toBe(false);
    finder.button.click();
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(input);
    expect(status()).toBe('Loading…');
    expect(titles()).toEqual([]);
    // Opened again while it loads: not asked for twice.
    finder.open();
    expect(asked).toHaveBeenCalledOnce();
    await settled();
    expect(status()).toMatch(/^Follow an animal’s line back through the fossil record/);
    expect(titles()).toEqual([
      'lion',
      'horse',
      'elephant',
      'whale',
      'kangaroo',
      'mammoth',
      'camel',
      'human',
      'Tyrannosaurus',
      'Triceratops',
    ]);
    finder.open();
    expect(asked).toHaveBeenCalledOnce();
  });

  it('lists what the words typed find, each with its silhouette or its group’s colour', async () => {
    const { finder, dialog, status, titles, type } = opened();
    finder.open();
    await settled();
    type('  lion ');
    expect(titles()[0]).toBe('lion');
    expect(status()).toBe(`${String(titles().length)} found`);
    const [first] = [...dialog.querySelectorAll('.famous-item')];
    expect(first?.querySelector('.famous-meta')?.textContent).toBe(
      'Panthera, a kind (genus) · in Felinae · living',
    );
    expect(
      first?.parentElement?.querySelector('a img.life-silhouette')?.getAttribute('width'),
    ).toBe('28');
    // Some of what "lion" finds has no silhouette: its group's colour stands in.
    expect(dialog.querySelector('.fossil-key.is-mammals')).not.toBeNull();
    type('Tyrannosaurus');
    expect(titles()[0]).toBe('Tyrannosaurus');
  });

  it('draws every animal with its group’s colour before the pictures have loaded', async () => {
    const { finder, dialog, titles } = opened(undefined, () => null);
    finder.open();
    await settled();
    expect(dialog.querySelectorAll('img')).toHaveLength(0);
    expect(dialog.querySelectorAll('.fossil-key')).toHaveLength(titles().length);
    expect(dialog.querySelectorAll('.fossil-key.is-dinosaurs')).toHaveLength(2);
  });

  it('says so when nothing answers, and what is not in yet', async () => {
    const { finder, status, titles, type } = opened();
    finder.open();
    await settled();
    type('zzzzzz');
    expect(status()).toBe(
      'No matching story or animal. Try a group such as mammals, or a topic such as feathers or flowers.',
    );
    expect(titles()).toEqual([]);
    type('');
    expect(titles()).toHaveLength(10);
  });

  it('closes and hands on the animal picked, with its group’s file', async () => {
    const { finder, dialog, onPick, type } = opened();
    finder.open();
    await settled();
    type('t. rex');
    dialog.querySelector<HTMLButtonElement>('.famous-item')?.click();
    expect(dialog.open).toBe(false);
    expect(onPick).toHaveBeenCalledExactlyOnceWith(
      { group: 'dinosaurs', node: named(dinosaurs, 'Tyrannosaurus'), known: 't. rex' },
      dinosaurs,
    );
  });

  it('closes by its close button or a tap outside it, not by a tap inside', async () => {
    const { finder, dialog } = opened();
    finder.open();
    await settled();
    dialog.querySelector('h2')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dialog.open).toBe(true);
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dialog.open).toBe(false);
    finder.open();
    expect(dialog.open).toBe(true);
    dialog.querySelector<HTMLButtonElement>('.famous-close')?.click();
    expect(dialog.open).toBe(false);
  });

  it('says the animals could not load, and asks again the next time it opens', async () => {
    const load = vi
      .fn<() => Promise<readonly LifeData[]>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue([mammals]);
    const { finder, dialog, asked, status, titles, type } = opened(load);
    finder.open();
    await settled();
    expect(status()).toBe('Could not load the animals. Try again later.');
    type('lion');
    expect(status()).toBe('Could not load the animals. Try again later.');
    expect(titles()).toEqual([]);
    dialog.close();
    finder.open();
    expect(status()).toBe('Loading…');
    await settled();
    expect(asked).toHaveBeenCalledTimes(2);
    expect(titles()[0]).toBe('lion');
  });
});

describe('the stories the finder offers above the animals (#1575)', () => {
  const withStory = () => opened(undefined, undefined, [FEATHERS_STORY]);

  it('offers “Feathered animals” above the suggested animals before anything is typed, while they load too', async () => {
    const { finder, dialog, stories } = withStory();
    finder.open();
    expect(stories()).toEqual(['Feathered animals']);
    await settled();
    expect(stories()).toEqual(['Feathered animals']);
    expect(dialog.querySelector('.life-stories-title')?.textContent).toBe('Stories');
    expect(dialog.querySelector('.life-story .life-question')?.textContent).toBe(
      'What did feathers look like before birds?',
    );
    expect(dialog.querySelector('.life-story .famous-meta')?.textContent).toBe(
      'How feathers evolved, from Jurassic fossils to Australian museum specimens',
    );
    // Above the animals, marked by its layer's icon.
    const section = dialog.querySelector('.life-stories');
    const list = dialog.querySelector('.life-found');
    expect(section && list && section.compareDocumentPosition(list)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(dialog.querySelector('.life-story-mark svg')).not.toBeNull();
  });

  it('offers it for words about feathers and the birds’ origin, not for other animals', async () => {
    const { finder, stories, status, type } = withStory();
    finder.open();
    await settled();
    for (const query of [
      'feather',
      'Feathers',
      'feathered',
      'dinosaur feathers',
      'bird origin',
      'the origin of birds',
      'feath',
    ]) {
      type(query);
      expect(stories(), query).toEqual(['Feathered animals']);
    }
    type('feathered');
    await settled();
    expect(status()).toBe('See the matching stories above.');
    for (const query of ['lion', 'fea', 'horse', 'zzzzzz']) {
      type(query);
      expect(stories(), query).toEqual([]);
    }
  });

  it('closes and hands on the story chosen', async () => {
    const { finder, dialog, onStory, onPick } = withStory();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="feathers"]')?.click();
    expect(dialog.open).toBe(false);
    expect(onStory).toHaveBeenCalledExactlyOnceWith(FEATHERS_STORY);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('asks nothing of a finder made without stories', async () => {
    const { finder, stories } = opened();
    finder.open();
    await settled();
    expect(stories()).toEqual([]);
    expect(storyAsked(FEATHERS_STORY, '  ')).toBe(true);
    expect(storyAsked(FEATHERS_STORY, 'origin')).toBe(true);
    expect(storyAsked(FEATHERS_STORY, 'bird')).toBe(false);
  });
});

describe('the Flowers story beside the feathered animals’ (#1599)', () => {
  const withBoth = () => opened(undefined, undefined, [FEATHERS_STORY, FLOWERS_STORY]);

  it('offers both before anything is typed, the flowers’ second', async () => {
    const { finder, stories } = withBoth();
    finder.open();
    await settled();
    expect(stories()).toEqual(['Feathered animals', 'Flowers']);
  });

  it('offers Flowers for words about flowering plants and their origin, and not for feathers', async () => {
    const { finder, stories, type } = withBoth();
    finder.open();
    await settled();
    for (const query of [
      'flower',
      'Flowers',
      'flowering plants',
      'angiosperm',
      'angiosperms',
      'pollen',
      'origin of flowers',
    ]) {
      type(query);
      expect(stories(), query).toEqual(['Flowers']);
    }
    type('feathers');
    expect(stories()).toEqual(['Feathered animals']);
  });

  it('hands on the Flowers story chosen', async () => {
    const { finder, dialog, onStory } = withBoth();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="flowers"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(FLOWERS_STORY);
  });
});

describe('the Trees story beside the others (#1602)', () => {
  const withAll = () => opened(undefined, undefined, [FEATHERS_STORY, FLOWERS_STORY, TREES_STORY]);

  it('offers all three before anything is typed, the trees’ third', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories()).toEqual(['Feathered animals', 'Flowers', 'Trees']);
  });

  it('offers Trees for words about trees, forests and wood, and not for flowers', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of [
      'tree',
      'Trees',
      'forest',
      'fossil forest',
      'wood',
      'petrified forest',
      'ginkgo',
    ]) {
      type(query);
      expect(stories(), query).toEqual(['Trees']);
    }
    type('flowers');
    expect(stories()).toEqual(['Flowers']);
  });

  it('hands on the Trees story chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="trees"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(TREES_STORY);
  });
});

describe('the Four-limbed animals story beside the others (#1728)', () => {
  const withAll = () =>
    opened(undefined, undefined, [FEATHERS_STORY, FLOWERS_STORY, TREES_STORY, TETRAPODS_STORY]);

  it('offers all four before anything is typed, the four-limbed animals’ last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories()).toEqual(['Feathered animals', 'Flowers', 'Trees', 'Four-limbed animals']);
  });

  it('offers Four-limbed animals for words about tetrapods and limbs, and not for trees', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['tetrapod', 'Tetrapods', 'four-limbed', 'fins to limbs', 'Tiktaalik']) {
      type(query);
      expect(stories(), query).toEqual(['Four-limbed animals']);
    }
    type('forest');
    expect(stories()).toEqual(['Trees']);
  });

  it('hands on the Four-limbed animals story chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="tetrapods"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(TETRAPODS_STORY);
  });
});

describe('the Back to the water story beside the others (#1753)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
    ]);

  it('offers all five before anything is typed, Back to the water last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories()).toEqual([
      'Feathered animals',
      'Flowers',
      'Trees',
      'Four-limbed animals',
      'Back to the water',
    ]);
  });

  it('offers Back to the water for words about the sea’s returns, and not for tetrapods', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['back to the sea', 'Ichthyosaur', 'whale', 'plesiosaur', 'Mosasaur']) {
      type(query);
      expect(stories(), query).toEqual(['Back to the water']);
    }
    type('tetrapod');
    expect(stories()).toEqual(['Four-limbed animals']);
  });

  it('hands on the Back to the water story chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="seaReturns"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(SEA_RETURNS_STORY);
  });
});

describe('the First animals story beside the others (#1757)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
    ]);

  it('offers all six before anything is typed, First animals last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories()).toEqual([
      'Feathered animals',
      'Flowers',
      'Trees',
      'Four-limbed animals',
      'Back to the water',
      'First animals',
    ]);
  });

  it('offers First animals for words about the first animals, and not for whales', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['Cambrian explosion', 'Dickinsonia', 'ediacaran', 'Burgess Shale']) {
      type(query);
      expect(stories(), query).toEqual(['First animals']);
    }
    type('whale');
    expect(stories()).toEqual(['Back to the water']);
  });

  it('hands on the First animals story chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="firstAnimals"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(FIRST_ANIMALS_STORY);
  });
});

describe('The road to mammals beside the others (#1759)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
    ]);

  it('offers all seven before anything is typed, The road to mammals last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories()).toEqual([
      'Feathered animals',
      'Flowers',
      'Trees',
      'Four-limbed animals',
      'Back to the water',
      'First animals',
      'The road to mammals',
    ]);
  });

  it('offers The road to mammals for words about synapsids and their ears, and not for tetrapods', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['synapsid', 'Dimetrodon', 'Lystrosaurus', 'middle ear', 'Morganucodon']) {
      type(query);
      expect(stories(), query).toEqual(['The road to mammals']);
    }
    type('tetrapod');
    expect(stories()).toEqual(['Four-limbed animals']);
  });

  it('hands on The road to mammals chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="synapsids"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(SYNAPSIDS_STORY);
  });
});

describe('Flight, four times beside the others (#1763)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
      FLIGHT_STORY,
    ]);

  it('offers all eight before anything is typed, Flight, four times last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories()).toEqual([
      'Feathered animals',
      'Flowers',
      'Trees',
      'Four-limbed animals',
      'Back to the water',
      'First animals',
      'The road to mammals',
      'Flight, four times',
    ]);
  });

  it('offers Flight, four times for words about flight, pterosaurs and bats, and not for flowers', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['flight', 'pterosaur', 'Meganeura', 'echolocation', 'Quetzalcoatlus']) {
      type(query);
      expect(stories(), query).toEqual(['Flight, four times']);
    }
    type('flowering');
    expect(stories()).toEqual(['Flowers']);
  });

  it('hands on Flight, four times chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="flight"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(FLIGHT_STORY);
  });
});

describe('First life beside the others (#1765)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
      FLIGHT_STORY,
      FIRST_LIFE_STORY,
    ]);

  it('offers all nine before anything is typed, First life last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories().at(-1)).toBe('First life');
    expect(stories()).toHaveLength(9);
  });

  it('offers First life for words about the earliest life, and not for flight', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['first life', 'stromatolite', 'LUCA', 'Strelley Pool', 'Apex chert']) {
      type(query);
      expect(stories(), query).toEqual(['First life']);
    }
    type('pterosaur');
    expect(stories()).toEqual(['Flight, four times']);
  });

  it('hands on First life chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="firstLife"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(FIRST_LIFE_STORY);
  });
});

describe('The dinosaurs beside the others (#1767)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
      FLIGHT_STORY,
      FIRST_LIFE_STORY,
      DINOSAURS_STORY,
    ]);

  it('offers all ten before anything is typed, the dinosaurs last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories().at(-1)).toBe('The dinosaurs');
    expect(stories()).toHaveLength(10);
  });

  it('offers the dinosaurs for words about them, and not for feathers', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['Triceratops', 'Ornithoscelida', 'Ischigualasto', 'sauropod', 'Tanis']) {
      type(query);
      expect(stories(), query).toEqual(['The dinosaurs']);
    }
    type('feathered');
    expect(stories()).toEqual(['Feathered animals']);
  });

  it('hands on the dinosaurs chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="dinosaurs"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(DINOSAURS_STORY);
  });
});

describe('The reef builders beside the others (#1770)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
      FLIGHT_STORY,
      FIRST_LIFE_STORY,
      DINOSAURS_STORY,
      REEFS_STORY,
    ]);

  it('offers all eleven before anything is typed, the reef builders last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories().at(-1)).toBe('Reef builders');
    expect(stories()).toHaveLength(11);
  });

  it('offers the reef builders for words about them, and not for dinosaurs', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['coral reef', 'rudist', 'archaeocyath', 'Capitan', 'stromatoporoid']) {
      type(query);
      expect(stories(), query).toEqual(['Reef builders']);
    }
    type('Triceratops');
    expect(stories()).toEqual(['The dinosaurs']);
  });

  it('hands on the reef builders chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="reefs"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(REEFS_STORY);
  });
});

describe('The horses beside the others (#1772)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
      FLIGHT_STORY,
      FIRST_LIFE_STORY,
      DINOSAURS_STORY,
      REEFS_STORY,
      HORSES_STORY,
    ]);

  it('offers all twelve before anything is typed, the horses last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories().at(-1)).toBe('Horses, not a straight line');
    expect(stories()).toHaveLength(12);
  });

  it('offers the horses for words about them, and not for reefs', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['Eohippus', 'Hipparion', 'Botai', 'Przewalski', 'horse domestication']) {
      type(query);
      expect(stories(), query).toEqual(['Horses, not a straight line']);
    }
    type('rudist');
    expect(stories()).toEqual(['Reef builders']);
  });

  it('hands on the horses chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="horses"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(HORSES_STORY);
  });
});

describe('The grasslands beside the others (#1781)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
      FLIGHT_STORY,
      FIRST_LIFE_STORY,
      DINOSAURS_STORY,
      REEFS_STORY,
      HORSES_STORY,
      GRASSLANDS_STORY,
    ]);

  it('offers all thirteen before anything is typed, the grasslands last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories().at(-1)).toBe('Grasses and grasslands');
    expect(stories()).toHaveLength(13);
  });

  it('offers the grasslands for words about them, and not for horses', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['grassland', 'phytoliths', 'savanna', 'C4 grasses', 'Pikermi']) {
      type(query);
      expect(stories(), query).toEqual(['Grasses and grasslands']);
    }
    type('Botai');
    expect(stories()).toEqual(['Horses, not a straight line']);
  });

  it('hands on the grasslands chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="grasslands"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(GRASSLANDS_STORY);
  });
});

describe('The apes before Homo beside the others (#1786)', () => {
  const withAll = () =>
    opened(undefined, undefined, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
      FIRST_ANIMALS_STORY,
      SYNAPSIDS_STORY,
      FLIGHT_STORY,
      FIRST_LIFE_STORY,
      DINOSAURS_STORY,
      REEFS_STORY,
      HORSES_STORY,
      GRASSLANDS_STORY,
      APES_STORY,
    ]);

  it('offers all fourteen before anything is typed, the apes last', async () => {
    const { finder, stories } = withAll();
    finder.open();
    await settled();
    expect(stories().at(-1)).toBe('Our ape ancestors before Homo');
    expect(stories()).toHaveLength(14);
  });

  it('offers the apes for words about them, and not for grass', async () => {
    const { finder, stories, type } = withAll();
    finder.open();
    await settled();
    for (const query of ['Lucy', 'Laetoli', 'bipedalism', 'Australopithecus', 'Toumai']) {
      type(query);
      expect(stories(), query).toEqual(['Our ape ancestors before Homo']);
    }
    type('phytoliths');
    expect(stories()).toEqual(['Grasses and grasslands']);
  });

  it('hands on the apes chosen', async () => {
    const { finder, dialog, onStory } = withAll();
    finder.open();
    await settled();
    dialog.querySelector<HTMLButtonElement>('[data-story="apes"]')?.click();
    expect(onStory).toHaveBeenCalledExactlyOnceWith(APES_STORY);
  });
});

describe('Life through time catalogue', () => {
  it('browses by start age without fetching animal data and remembers the chosen shelf', async () => {
    const { finder, dialog, asked, stories, type, titles } = opened(undefined, undefined, [
      FEATHERS_STORY,
      FIRST_LIFE_STORY,
      FLOWERS_STORY,
    ]);
    finder.open();
    const choose = (name: string) => {
      const button = [...dialog.querySelectorAll('button')].find(
        (each) => each.textContent === name,
      );
      if (!button) throw new Error(name);
      button.click();
    };
    choose('By age');
    expect(stories()).toEqual(['First life', 'Flowers', 'Feathered animals']);
    expect(dialog.querySelector('.life-story-age')?.textContent).toContain(
      '4,150 million years ago',
    );
    dialog.close();
    finder.open();
    expect(stories()[0]).toBe('First life');
    expect(asked).not.toHaveBeenCalled();
    choose('Animals');
    expect(stories()).toEqual([]);
    await settled();
    expect(titles()[0]).toBe('lion');
    choose('Marsupials');
    expect(titles().slice(0, 3)).toEqual(['Marsupials', 'Diprotodon', 'marsupial lion']);
    expect(stories()).toEqual([]);
    type('first flowers');
    expect(stories()).toContain('Flowers');
    choose('Stories');
    expect(stories()[0]).toBe('Feathered animals');
    expect(asked).toHaveBeenCalledOnce();
  });
});

describe('the finder opened from Layers (#2246)', () => {
  it('Given another shelf and words typed last, Then it opens on every story', async () => {
    const list = [FEATHERS_STORY, HORSES_STORY];
    const { finder, dialog, input, type, titles } = opened(undefined, undefined, list);
    type('lion');
    await settled();
    dialog.close();
    finder.openStories();
    expect(dialog.open).toBe(true);
    expect(input.value).toBe('');
    expect(titles()).toEqual(list.map((story) => story.title));
  });
});
