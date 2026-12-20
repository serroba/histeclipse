import { CHICXULUB, DINOSAUR_MAP, TYRANNOSAURUS } from './destinations';
import { showsFrame } from './frame';
import type { ViewState } from '../state/viewState';

function onMap(state: ViewState) {
  return (
    state.explore === DINOSAUR_MAP.id &&
    state.view === 'free' &&
    state.lineages === null &&
    state.tree === null &&
    state.layers.has('fossils') &&
    showsFrame(state, DINOSAUR_MAP.frame)
  );
}

export function stops(state: ViewState): {
  before: boolean;
  after: boolean;
  atFossil: boolean;
  atMap: boolean;
  atImpact: boolean;
} {
  const after = state.explore === CHICXULUB.id;
  const earth = state.mode === 'globe' && state.focus === 'earth' && state.deepScale === 'all';
  const map = earth && onMap(state);
  const before = state.explore === TYRANNOSAURUS.id || map;
  // The Tyrannosaurus site is recorded in the 70 Ma bin (5 Myr intervals).
  const atFossil =
    before &&
    earth &&
    state.layers.has('fossils') &&
    state.finds?.group === 'dinosaurs' &&
    state.ma !== null &&
    Math.round(state.ma / 5) * 5 === 70;
  const atImpact = after && earth && state.layers.has('extinctions') && state.ma === 66;
  return { before, after, atFossil, atImpact, atMap: map && !atFossil };
}

export function dinosaurTitle(state: ViewState): string | null {
  if (state.explore === null || state.lineages || state.tree !== null) return null;
  const { atMap, atFossil, atImpact } = stops(state);
  if (atImpact) return 'Chicxulub';
  if (atMap) return 'Age of dinosaurs';
  if (!atFossil) return null;
  if (state.layers.has('temperature')) return 'Dinosaur habitat';
  return state.finds?.pbdb === 38613 ? 'Tyrannosaurus' : 'Dinosaur fossil';
}
