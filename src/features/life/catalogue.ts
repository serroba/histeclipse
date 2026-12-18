import { element } from '../../ui/dom';
import type { FinderStory } from '../feature';
import './catalogue.css';

const QUESTIONS: Readonly<Record<string, string>> = {
  feathers: 'What did feathers look like before birds?',
  flowers: 'What can pollen tell us about the first flowers?',
  trees: 'What grew in the earliest forests?',
  tetrapods: 'How did fins become limbs?',
  seaReturns: 'Which land animals went back to sea?',
  firstAnimals: 'Which early animals have relatives alive today?',
  synapsids: 'How did jaw bones become part of the ear?',
  flight: 'How did four groups evolve flight independently?',
  firstLife: 'Which traces of early life can we trust?',
  dinosaurs: 'Which branches survived the impact?',
  reefs: 'Who built reefs before modern corals?',
  horses: 'How many toes did early horses have?',
  grasslands: 'How do we know where grasses spread?',
  apes: 'Who walked upright and still climbed trees?',
};

export function questionFor(story: FinderStory): string {
  return QUESTIONS[story.id] ?? story.summary;
}

export type Shelf = 'Stories' | 'By age' | 'Animals' | 'Marsupials';

/** Keep the browse controls available while the reader scrolls through a long catalogue. */
export function catalogueControls(
  choose: (shelf: Shelf) => void,
  openTree: ((view: 'all' | 'fossils') => void) | undefined,
): { root: HTMLElement; select(active: Shelf | null): void } {
  const root = element('div', { class: 'life-browse', role: 'group', 'aria-label': 'Browse life' });
  const buttons = new Map<Shelf, HTMLButtonElement>();
  for (const shelf of ['Stories', 'By age', 'Animals', 'Marsupials'] as const) {
    const button = element('button', { type: 'button' }, shelf);
    button.addEventListener('click', () => {
      choose(shelf);
    });
    buttons.set(shelf, button);
    root.append(button);
  }
  if (openTree !== undefined) {
    const tree = element('button', { type: 'button', 'aria-label': 'Tree of life' }, 'Tree');
    tree.addEventListener('click', () => {
      openTree('all');
    });
    const fossils = element('button', { type: 'button' }, '3D fossil tree');
    fossils.addEventListener('click', () => {
      openTree('fossils');
    });
    root.append(tree, fossils);
  }
  return {
    root,
    select(active: Shelf | null) {
      for (const [shelf, button] of buttons) {
        button.setAttribute('aria-pressed', String(shelf === active));
      }
    },
  };
}

export function comparisonMenu(
  dialog: HTMLDialogElement,
  open: (preset: 'grass' | 'boundary') => void,
): HTMLElement {
  const select = element(
    'select',
    { 'aria-label': 'Compare stories' },
    element('option', { value: '' }, 'Compare stories…'),
    element('option', { value: 'grass' }, 'Horses and grasslands'),
    element('option', { value: 'boundary' }, 'Mammals and dinosaurs at 66 Ma'),
  );
  select.addEventListener('change', () => {
    const choice = select.value;
    select.value = '';
    if (choice === 'grass' || choice === 'boundary') {
      dialog.close();
      open(choice);
    }
  });
  return select;
}
