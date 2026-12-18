/** Two stops on the same globe (#1866). Each also works as the first page of a visit. */
import {
  CHICXULUB,
  destinationAnchor,
  TYRANNOSAURUS,
  type Destination,
} from '../../explore/destinations';
import type { ViewOpener } from '../../explore/open';
import { storyless } from '../../explore/storyless';
import type { ViewState } from '../../state/viewState';
import { anchorQuery } from '../../text/anchors';
import { element } from '../../ui/dom';
import { setText } from '../../util/pageWrites';
import { visitLife } from '../lifeJourney';
import type { FitLine } from './fitLine';
import { journeyEvidence } from './journeyEvidence';
import './dinosaurJourney.css';

function action(label: string, run: () => void) {
  const button = element('button', { type: 'button', class: 'explore-fit' }, label);
  button.addEventListener('click', run);
  return button;
}

function temperature(current: string): string {
  const params = new URLSearchParams(current);
  const layers = new Set((params.get('layers') ?? '').split(','));
  if (!layers.delete('temperature')) layers.add('temperature');
  params.set('layers', [...layers].join(','));
  return params.toString();
}

// Back restores the settled camera, selected site and layers, even after a reload.
// A shared URL carries neither the reader's history nor an instruction to play.
function fromFossil() {
  const entry: unknown = history.state;
  return (
    entry !== null &&
    typeof entry === 'object' &&
    'fromFossil' in entry &&
    entry.fromFossil === true
  );
}

function stops(state: ViewState) {
  const before = state.explore === TYRANNOSAURUS.id;
  const after = state.explore === CHICXULUB.id;
  const earth = state.mode === 'globe' && state.focus === 'earth' && state.deepScale === 'all';
  // The Tyrannosaurus site is recorded in the 70 Ma bin (5 Myr intervals).
  const atFossil =
    before &&
    earth &&
    state.layers.has('fossils') &&
    state.finds?.group === 'dinosaurs' &&
    state.ma !== null &&
    Math.round(state.ma / 5) * 5 === 70;
  const atImpact = after && earth && state.layers.has('extinctions') && state.ma === 66;
  return { before, after, atFossil, atImpact };
}

function arrive(current: string, destination: Destination, stories: readonly string[]) {
  const params = new URLSearchParams(current);
  // Release the previous find and the other stop's layers, keeping unrelated choices.
  for (const key of ['finds', 'dated', 'projection']) params.delete(key);
  const remove = destination === CHICXULUB ? ['fossils', 'temperature'] : ['extinctions'];
  const query = anchorQuery(destinationAnchor(destination), params.toString());
  return storyless(query, [...stories, ...remove], destination.view);
}

function prompt(state: ViewState, atFossil: boolean, after: boolean): string {
  if (after) return 'Chicxulub · What happened after the asteroid hit?';
  if (!atFossil) return 'The last dinosaurs';
  if (state.layers.has('temperature')) return 'Modelled annual surface temperature';
  const subject = state.finds?.pbdb === 38613 ? 'T. rex' : 'the fossil';
  return 'Lift ' + subject + ' to see its family before the impact.';
}

export function dinosaurJourney(
  opener: Pick<ViewOpener, 'query'>,
  pick: (key: string) => void,
  stories: readonly string[],
): FitLine & {
  open(destination: Destination): boolean;
  evidence: ReturnType<typeof journeyEvidence>['show'];
} {
  function open(destination: Destination): boolean {
    if (destination !== TYRANNOSAURUS && destination !== CHICXULUB) return false;
    opener.query((current) => arrive(current, destination, stories));
    visitLife(destination === CHICXULUB ? 'Chicxulub' : 'Tyrannosaurus');
    return true;
  }

  const root = element('div', { class: 'dinosaur-journey', hidden: '' });
  const cue = element('span');
  const climate = action('Temperature', () => {
    opener.query(temperature);
    visitLife('Dinosaur habitat');
  });
  const impact = action('Chicxulub impact · 66 Ma →', () => {
    open(CHICXULUB);
    history.replaceState({ ...history.state, fromFossil: true }, '');
    back.textContent = '← Back to fossil';
    play.focus();
  });
  const back = action('Start with T. rex', () => {
    if (fromFossil()) history.back();
    else open(TYRANNOSAURUS);
  });
  const play = action('Play impact', () => {
    pick('extinction:watch:chicxulub');
  });
  play.classList.add('journey-play');
  const evidence = journeyEvidence(() => {
    pick('extinction:chicxulub');
  });
  const fossil = action('Find T. rex', () => {
    open(TYRANNOSAURUS);
  });
  const refocus = action('Chicxulub · 66 Ma', () => {
    open(CHICXULUB);
  });
  root.append(cue, fossil, climate, impact, refocus, play, evidence.button, back, evidence.section);
  return {
    root,
    open,
    evidence: evidence.show,
    render(state: ViewState) {
      const { before, after, atFossil, atImpact } = stops(state);
      if (!before && !after && root.hidden === true) return;
      if (!atImpact) evidence.reset();
      root.hidden = !before && !after;
      root.toggleAttribute('data-active', atFossil || atImpact);
      if (root.hidden) return;
      setText(cue, prompt(state, atFossil, after));
      climate.hidden = !atFossil;
      climate.setAttribute('aria-pressed', String(state.layers.has('temperature')));
      impact.hidden = !atFossil;
      fossil.hidden = !before || atFossil;
      refocus.hidden = !after || atImpact;
      play.hidden = evidence.button.hidden = !atImpact;
      back.hidden = !after;
      setText(back, fromFossil() ? '← Back to fossil' : 'Start with T. rex');
    },
  };
}
