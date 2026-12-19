import type { ViewOpener } from '../explore/open';
import { welcomeAnchor } from '../explore/destinations';
import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import { element } from '../ui/dom';
import { journeyButton, startBirdJourney } from './lifeJourney';
import './discover.css';

function question(label: string, hint: string, open: () => void) {
  const button = element(
    'button',
    { type: 'button' },
    element('span', {}, label),
    element('small', {}, hint),
    element('span', { 'aria-hidden': 'true' }, '→'),
  );
  button.addEventListener('click', open);
  return button;
}

function choices(opener: ViewOpener) {
  return element(
    'div',
    { class: 'discover-choices', id: 'discover-choices', hidden: '' },
    question('Who were T. rex’s relatives?', '3D family tree', () => {
      opener.query(() => 'lineages=3d:dinosaurs:38613@70.5');
    }),
    question('Where did mammoths live?', 'Ice age', () => {
      opener.anchor({
        body: 'earth',
        view: 'ma=0.021&scale=ice&life=mammals:157625:43266&cam=46,-84,3',
      });
    }),
    question('What can a horse tooth tell us?', 'Grasslands', () => {
      opener.anchor({
        body: 'earth',
        view: 'ma=17&scale=all&layers=horses&cam=43.02,-100.56,2.4',
        pick: 'horse:merychippus-primus-sheep-creek',
      });
    }),
    question('Did Earth freeze over?', 'Snowball Earth', () => {
      opener.anchor({
        body: 'earth',
        view: 'ma=700&scale=eons&layers=snowball&cam=5,140,3',
        pick: 'snowball:franklin',
      });
    }),
    question('Could an eclipse stop a battle?', '585 BCE', () => {
      opener.anchor(welcomeAnchor());
    }),
    journeyButton(),
  );
}

// Keep one question in sight after the welcome is retired. Opening the rest
// expands the header in place, so the globe stays interactive.
export function mountDiscover(
  welcome: HTMLElement,
  store: Store<ViewState>,
  opener: ViewOpener,
): void {
  const more = choices(opener);
  const toggle = element(
    'button',
    {
      type: 'button',
      class: 'discover-toggle',
      'aria-controls': more.id,
      'aria-expanded': 'false',
    },
    'Discover',
    element('span', { 'aria-hidden': 'true' }, '⌄'),
  );
  const bird = element(
    'button',
    { type: 'button', class: 'discover-bird' },
    'Is a chicken a dinosaur?',
    element('span', { 'aria-hidden': 'true' }, '→'),
  );
  const root = element(
    'nav',
    { class: 'discover', 'aria-label': 'Discover journeys' },
    toggle,
    bird,
    more,
  );
  welcome.after(root);

  function expand(open: boolean) {
    more.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => {
    expand(more.hidden === true);
  });
  bird.addEventListener('click', startBirdJourney);
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || more.hidden === true) return;
    event.stopPropagation();
    expand(false);
    toggle.focus();
  });
  document.addEventListener('click', (event) => {
    if (more.hidden === false && !(event.target instanceof Node && toggle.contains(event.target)))
      expand(false);
  });
  function show(state: ViewState) {
    const available =
      state.mode === 'globe' &&
      state.focus === 'earth' &&
      state.view === 'free' &&
      state.camera.distance <= 12 &&
      state.layers.size === 0 &&
      !state.life &&
      !state.finds &&
      !state.lineages &&
      !state.investigation &&
      !state.comparison &&
      !state.selection &&
      state.on === null;
    if (root.hidden === available) {
      root.hidden = !available;
      if (!available) expand(false);
    }
  }
  show(store.get());
  store.subscribe(show);
}
