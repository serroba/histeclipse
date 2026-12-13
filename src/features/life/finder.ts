/**
 * Find an animal: a box that takes the name a reader knows, and the animals in the fossil
 * groups it finds, each opening its story. The groups' files load when it first opens.
 */

import type { LifeData } from '../../data/lifeStories';
import type { FinderStory } from '../feature';
import { element } from '../../ui/dom';
import { layerIcon } from '../../ui/icons';
import type { LifePictures } from './lifePictures';
import { findAnimals, SUGGESTED, type Found } from './names';
import { pictureOf, silhouetteImage } from './pictures';

export interface LifeFinder {
  readonly button: HTMLButtonElement;
  readonly dialog: HTMLDialogElement;
  readonly open: () => void;
}

/** The stories offered, and what choosing one does. */
export interface FinderStories {
  readonly list: readonly FinderStory[];
  readonly open: (story: FinderStory) => void;
}

const NO_STORIES: FinderStories = { list: [], open: () => undefined };

/** Shorter than this, a query finds a story only if it holds one of its words whole. */
const STORY_PREFIX = 5;

/**
 * Whether a query asks for a story: nothing typed yet, or it holds one of the story's words
 * ("dinosaur feathers" holds "feathers"), or is the start of one, five letters or more ("feath").
 */
export function storyAsked(story: FinderStory, query: string): boolean {
  const asked = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (asked === '') return true;
  return story.words.some((word) => {
    const said = word.toLowerCase();
    return asked.includes(said) || (asked.length >= STORY_PREFIX && said.startsWith(asked));
  });
}

/** A story in the finder: its layer's icon, its title and what it tells. */
function storyItem(story: FinderStory, pick: () => void): HTMLElement {
  const row = element(
    'button',
    { type: 'button', class: 'famous-item life-story', 'data-story': story.id },
    element(
      'span',
      { class: 'life-story-mark', 'aria-hidden': 'true' },
      layerIcon(story.layer, 22),
    ),
    element(
      'span',
      { class: 'famous-text' },
      element('span', { class: 'famous-title' }, story.title),
      element('span', { class: 'famous-meta' }, story.summary),
    ),
  );
  row.addEventListener('click', pick);
  return element('li', {}, row);
}

const INTRO =
  'Follow an animal’s line back through the fossil record: where its kind was found as the continents moved, and how warm the world was. Mammals, dinosaurs, birds, reptiles, amphibians, fishes, trilobites and ammonoids. Try:';
const NONE =
  'No such animal among the fossil groups told here. Insects, shellfish, corals and plants are not in yet.';

/** What a found animal is, under its name: a kind or a lineage, in what, living or not. */
export function described(found: Found, data: LifeData): string {
  const { node } = found;
  const genus = node.sites.length > 0;
  const kind = genus ? 'a kind (genus)' : `a lineage (${node.rank})`;
  const parent = data.nodes[node.parent];
  return [
    found.known === '' ? kind : `${node.name}, ${kind}`,
    parent === undefined ? data.name : `in ${parent.name}`,
    ...(node.living ? ['living'] : genus ? ['extinct'] : []),
  ].join(' · ');
}

/** A found animal in the list: its silhouette, or its group's colour, and what it is. */
function item(
  found: Found,
  data: LifeData,
  pictures: LifePictures | null,
  pick: () => void,
): HTMLElement {
  const silhouette = pictureOf(pictures, found.node.name)?.silhouette ?? null;
  const row = element(
    'button',
    { type: 'button', class: 'famous-item' },
    silhouette === null
      ? element('span', { class: `fossil-key is-${found.group}` })
      : silhouetteImage(silhouette, 28),
    element(
      'span',
      { class: 'famous-text' },
      element(
        'span',
        { class: 'famous-title' },
        found.known === '' ? found.node.name : found.known,
      ),
      element('span', { class: 'famous-meta' }, described(found, data)),
    ),
  );
  row.addEventListener('click', pick);
  return element('li', {}, row);
}

/** The stories the query asks for, above the animals, offered while they load too: how many. */
function showStories(
  made: ReturnType<typeof frame>,
  stories: FinderStories,
  query: string,
): number {
  const asked = stories.list.filter((story) => storyAsked(story, query));
  made.stories.hidden = asked.length === 0;
  made.storyList.replaceChildren(
    ...asked.map((story) =>
      storyItem(story, () => {
        made.dialog.close();
        stories.open(story);
      }),
    ),
  );
  return asked.length;
}

/** The finder's elements, made once. */
function frame() {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'search-open life-open',
      'aria-label': 'Find an animal and follow its story',
      title: 'An animal’s story',
    },
    element('span', { class: 'life-open-mark', 'aria-hidden': 'true' }, '🦴'),
    element('span', { class: 'icon-label' }, 'Animals'),
  );
  const input = element('input', {
    type: 'search',
    class: 'search-input',
    placeholder: 'Lion, horse, mammoth, Tyrannosaurus…',
    'aria-label': 'Find an animal',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const status = element('p', { class: 'famous-intro', role: 'status' });
  const list = element('ul', { class: 'famous-list life-found' });
  const storyList = element('ul', { class: 'famous-list' });
  const stories = element(
    'section',
    { class: 'life-stories', 'aria-labelledby': 'life-stories-title', hidden: '' },
    element('h3', { id: 'life-stories-title', class: 'life-stories-title' }, 'Stories'),
    storyList,
  );
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
  const dialog = element(
    'dialog',
    { class: 'famous-dialog life-finder', 'aria-labelledby': 'life-finder-title' },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'life-finder-title' }, 'An animal’s story'),
      close,
    ),
    element('div', { class: 'search-box' }, input),
    stories,
    status,
    list,
  );
  return { button, input, status, list, stories, storyList, close, dialog };
}

export function createLifeFinder(
  load: () => Promise<readonly LifeData[]>,
  onPick: (found: Found, data: LifeData) => void,
  pictures: () => LifePictures | null,
  stories: FinderStories = NO_STORIES,
): LifeFinder {
  const made = frame();
  let groups: readonly LifeData[] | null = null;
  let state: 'idle' | 'loading' | 'failed' = 'idle';

  function show(found: readonly { readonly found: Found; readonly data: LifeData }[]): void {
    made.list.replaceChildren(
      ...found.map(({ found: each, data }) =>
        item(each, data, pictures(), () => {
          made.dialog.close();
          onPick(each, data);
        }),
      ),
    );
  }

  function render(): void {
    const query = made.input.value.trim();
    const storiesFound = showStories(made, stories, query);
    if (groups === null) {
      made.status.textContent =
        state === 'failed' ? 'Could not load the animals. Try again later.' : 'Loading…';
      made.list.replaceChildren();
      return;
    }
    const all = groups;
    const found = (
      query === ''
        ? SUGGESTED.flatMap((name) => findAnimals(all, name, 1))
        : findAnimals(all, query)
    ).flatMap((each) =>
      all.flatMap((data) => (data.id === each.group ? [{ found: each, data }] : [])),
    );
    made.status.textContent =
      query === ''
        ? INTRO
        : found.length === 0
          ? storiesFound === 0
            ? NONE
            : 'No animal of that name; the story above tells of it.'
          : `${String(found.length)} found`;
    show(found);
  }

  function open(): void {
    if (!made.dialog.open) made.dialog.showModal();
    made.input.focus();
    made.input.select();
    if (groups === null && state !== 'loading') {
      state = 'loading';
      load().then(
        (loaded) => {
          groups = loaded;
          state = 'idle';
          render();
        },
        () => {
          state = 'failed';
          render();
        },
      );
    }
    render();
  }

  made.button.addEventListener('click', open);
  made.input.addEventListener('input', render);
  made.close.addEventListener('click', () => {
    made.dialog.close();
  });
  made.dialog.addEventListener('click', (event) => {
    if (event.target === made.dialog) made.dialog.close();
  });
  return { button: made.button, dialog: made.dialog, open };
}
