import { birdJourneyButton } from '../birdJourney';
import { journeyButton } from '../lifeJourney';
/**
 * Find an animal: a box that takes the name a reader knows, and the animals in the fossil
 * groups it finds, each opening its story. The groups load when the reader searches or asks for animals.
 */

import { comparisonMenu } from './catalogue';
import type { LifeData } from '../../data/lifeStories';
import type { FinderStory } from '../feature';
import { formatMa } from '../../time/format';
import { catalogueControls, questionFor, type Shelf } from './catalogue';
import { element } from '../../ui/dom';
import { layerIcon } from '../../ui/icons';
import type { LifePictures } from './lifePictures';
import { everydayNames, findAnimals, MARSUPIALIA, SUGGESTED, type Found } from './names';
import { pictureOf, silhouetteLink } from './pictures';

export interface LifeFinder {
  readonly button: HTMLButtonElement;
  readonly dialog: HTMLDialogElement;
  readonly open: () => void;
  /** Open on the Stories shelf, whatever was looked at or typed last (#2246). */
  readonly openStories: () => void;
}

/** The stories offered, and what choosing one does. */
export interface FinderStories {
  readonly preview?: (name: string) => HTMLElement;
  readonly museums?: (query: string, close: () => void) => void;
  readonly compare?: (preset: 'grass' | 'boundary') => void;
  readonly openFossilTree?: () => void;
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
  if (
    asked.length >= STORY_PREFIX &&
    [story.title, story.summary, questionFor(story)].some((text) =>
      text.toLowerCase().includes(asked),
    )
  )
    return true;
  return story.words.some((word) => {
    const said = word.toLowerCase();
    return asked.includes(said) || (asked.length >= STORY_PREFIX && said.startsWith(asked));
  });
}

/** A story in the finder: its layer's icon, its title and what it tells. */
function storyItem(story: FinderStory, byAge: boolean, pick: () => void): HTMLElement {
  const question = questionFor(story);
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
      byAge ? element('span', { class: 'life-story-age' }, `Starts ${formatMa(story.fromMa)}`) : '',
      element('span', { class: 'famous-title' }, story.title),
      byAge || question === story.summary
        ? ''
        : element('span', { class: 'life-question' }, question),
      element('span', { class: 'famous-meta' }, story.summary),
    ),
  );
  row.addEventListener('click', pick);
  return element('li', {}, row);
}

const INTRO =
  'Follow an animal’s line back through the fossil record. Try a familiar name or choose one below.';
const NONE =
  'No matching story or animal. Try a group such as mammals, or a topic such as feathers or flowers.';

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
    ...(silhouette === null ? [element('span', { class: `fossil-key is-${found.group}` })] : []),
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
  return silhouette === null
    ? element('li', {}, row)
    : element('li', { class: 'life-illustrated-item' }, silhouetteLink(silhouette, 28), row);
}

/** The stories the query asks for, above the animals, offered while they load too. */
function showStories(
  made: ReturnType<typeof frame>,
  stories: FinderStories,
  query: string,
  shelf: Shelf,
): void {
  if ((shelf === 'Animals' || shelf === 'Marsupials') && query === '') {
    made.stories.hidden = true;
    made.storyList.replaceChildren();
    return;
  }
  const asked = stories.list.filter((story) => storyAsked(story, query));
  const byAge = shelf === 'By age' && query === '';
  if (byAge) asked.sort((a, b) => b.fromMa - a.fromMa);
  made.heading.textContent = byAge ? 'Story openings · oldest first' : 'Stories';
  made.stories.hidden = asked.length === 0;
  made.storyList.replaceChildren(
    ...asked.map((story) =>
      storyItem(story, byAge, () => {
        made.dialog.close();
        stories.open(story);
      }),
    ),
  );
}

/** The finder's elements, made once. */
function frame() {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'search-open life-open',
      'aria-label': 'Life · Browse stories and animals',
      title: 'Life through time',
    },
    element('span', { class: 'life-open-mark', 'aria-hidden': 'true' }, '🦴'),
    element('span', { class: 'icon-label' }, 'Life'),
  );
  const input = element('input', {
    type: 'search',
    class: 'search-input',
    placeholder: 'Search stories and animals…',
    'aria-label': 'Find an animal or story',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const status = element('p', { class: 'famous-intro', role: 'status' });
  const list = element('ul', { class: 'famous-list life-found' });
  const storyList = element('ul', { class: 'famous-list' });
  const heading = element(
    'h3',
    { id: 'life-stories-title', class: 'life-stories-title' },
    'Stories',
  );
  const stories = element(
    'section',
    { class: 'life-stories', 'aria-labelledby': 'life-stories-title', hidden: '' },
    heading,
    storyList,
  );
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
  const results = element('div', { class: 'life-results' }, stories, status, list);
  const dialog = element(
    'dialog',
    { class: 'famous-dialog life-finder', 'aria-labelledby': 'life-finder-title' },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'life-finder-title' }, 'Life through time'),
      close,
    ),
    element('div', { class: 'search-box' }, input),
    results,
  );
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  return { button, input, status, list, stories, storyList, dialog, heading, results };
}

function resultText(query: string, count: number, stories: number): string {
  if (!query) return INTRO;
  if (count > 0) return `${String(count)} found`;
  return stories === 0 ? NONE : 'See the matching stories above.';
}

function marsupialPicks(groups: readonly LifeData[]): Found[] {
  const mammals = groups.find((data) => data.id === 'mammals');
  if (!mammals) return [];
  const picks = [
    'Diprotodon',
    'Thylacoleo',
    'Procoptodon',
    'Thylacinus',
    'Palorchestes',
    'Zygomaturus',
    'Macropus',
    'Phascolarctos',
    'Vombatus',
    'Sarcophilus',
    'Didelphis',
  ];
  const lineage = mammals.nodes.find((node) => node.pbdb === MARSUPIALIA);
  return [
    ...(lineage ? [{ group: mammals.id, node: lineage, known: 'Marsupials' }] : []),
    ...picks.flatMap((name) => {
      const node = mammals.nodes.find((each) => each.name === name && each.sites.length > 0);
      return node
        ? [{ group: mammals.id, node, known: everydayNames(mammals.id, name)[0] ?? '' }]
        : [];
    }),
  ];
}

function populateAnimals(
  made: ReturnType<typeof frame>,
  groups: readonly LifeData[],
  pictures: () => LifePictures | null,
  onPick: (found: Found, data: LifeData) => void,
  shelf: Shelf,
  preview: FinderStories['preview'],
): void {
  const query = made.input.value.trim();
  const storiesFound = made.storyList.childElementCount;
  const marsupials = !query && shelf === 'Marsupials';
  const found = marsupials
    ? marsupialPicks(groups)
    : query === ''
      ? SUGGESTED.flatMap((name) => findAnimals(groups, name, 1))
      : findAnimals(groups, query);
  made.status.textContent = marsupials
    ? 'Follow marsupials through time, from giant Australian herbivores to living opossums.'
    : resultText(query, found.length, storiesFound);
  made.list.replaceChildren(
    ...found.flatMap((each) => {
      const data = groups.find((group) => group.id === each.group);
      if (!data) return [];
      const row = item(each, data, pictures(), () => {
        made.dialog.close();
        onPick(each, data);
      });
      if (marsupials && preview && each.node.sites.length) row.append(preview(each.node.name));
      return [row];
    }),
  );
}

function browseButtons(
  made: ReturnType<typeof frame>,
  browse: ReturnType<typeof catalogueControls>,
  stories: FinderStories,
): void {
  if (stories.list.length > 0) made.results.before(browse.root);
  if (stories.museums) {
    const search = element(
      'button',
      { type: 'button', class: 'life-search-collections', 'aria-haspopup': 'dialog' },
      'Search fossil collections',
    );
    search.addEventListener('click', () => {
      stories.museums?.(made.input.value.trim(), () => {
        made.dialog.close();
      });
    });
    made.status.after(search);
  }
  if (stories.compare) browse.root.prepend(journeyButton(), birdJourneyButton());
  if (stories.compare) browse.root.append(comparisonMenu(made.dialog, stories.compare));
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

  let shelf: Shelf = stories.list.length ? 'Stories' : 'Animals';
  const choose = (choice: Shelf): void => {
    shelf = choice;
    made.input.value = '';
    refresh();
  };
  const browse = catalogueControls(
    choose,
    stories.openFossilTree &&
      (() => {
        made.dialog.close();
        stories.openFossilTree?.();
      }),
  );
  browseButtons(made, browse, stories);

  function showAnimals(): void {
    if (made.status.hidden === true) return;
    if (groups === null && state === 'idle') {
      state = 'loading';
      load().then(
        (loaded) => {
          groups = loaded;
          state = 'idle';
          showAnimals();
        },
        () => {
          state = 'failed';
          showAnimals();
        },
      );
    }
    if (groups === null) {
      made.status.textContent =
        state === 'failed' ? 'Could not load the animals. Try again later.' : 'Loading…';
      return;
    }
    populateAnimals(made, groups, pictures, onPick, shelf, stories.preview);
  }

  function render(): void {
    const query = made.input.value.trim();
    browse.select(query ? null : shelf);
    showStories(made, stories, query, shelf);
    made.list.replaceChildren();
    made.status.hidden = !query && shelf !== 'Animals' && shelf !== 'Marsupials';
    showAnimals();
  }

  function refresh(): void {
    made.results.scrollTop = 0;
    render();
  }

  function open(): void {
    if (!made.dialog.open) made.dialog.showModal();
    const top = made.results.scrollTop;
    if (!stories.list.length) made.input.focus();
    if (state === 'failed') state = 'idle';
    render();
    made.results.scrollTop = top;
  }

  made.button.addEventListener('click', open);
  made.input.addEventListener('input', refresh);
  function openStories(): void {
    choose('Stories');
    open();
  }

  return { button: made.button, dialog: made.dialog, open, openStories };
}
