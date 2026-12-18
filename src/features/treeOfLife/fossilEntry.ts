import type { LineageGroup, Lineages, Place } from '../../data/lineages';
import { angularDistance } from '../../eclipses/visibility';
import type { Globe } from '../../globe/globe';
import { layerTurned, type ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import { errorMessage } from '../../util/errors';
import type { PartContext } from '../part';
import type { Unfold } from './unfold';

export type EntryGlobe = Pick<Globe, 'addLayer' | 'zoomTo' | 'setCamera'>;
type Load = (group: LineageGroup) => Promise<Lineages>;

function available(state: ViewState) {
  return (
    state.mode === 'globe' &&
    state.focus === 'earth' &&
    state.view === 'free' &&
    state.tree === null &&
    !state.lineages &&
    state.deepScale === 'all' &&
    (state.dated === null || state.dated === 'biostratigraphy')
  );
}

function key(state: ViewState) {
  return state.finds && state.layers.has('fossils') && available(state) ? state.ma : null;
}

// A cell is an aggregate. Resolve it to the closest actual record of that genus in
// this interval. Never borrow an older or younger site to complete the journey.
function match(lines: Lineages, genus: string, ma: number, where: Place) {
  const node = lines.nodes.find((n) => n.name === genus && n.track.length > 0);
  const bin = Math.round(ma / lines.stepMa) * lines.stepMa;
  const point = node?.track
    .filter((s) => s.ma === bin)
    .sort((a, b) => angularDistance(a, where) - angularDistance(b, where))[0];
  return node && point
    ? { group: lines.id, pbdb: node.pbdb, site: node.track.indexOf(point) }
    : null;
}

function reportFailure(context: PartContext) {
  return (error: unknown) => {
    context.notify('Could not open the fossil branch: ' + errorMessage(error));
  };
}

function entryRoot() {
  return element('div', {
    class: 'fossil-entry',
    hidden: '',
    role: 'group',
    'aria-label': 'Fossil branches',
  });
}

export function fossilEntry(
  context: PartContext,
  globe: EntryGlobe | undefined,
  load: Load,
  hold: () => void,
): {
  root: HTMLElement;
  key: typeof key;
  render(state: ViewState): void;
  resume: () => boolean;
  unfold: (group: LineageGroup, genus: string, where: Place) => void;
} {
  const root = entryRoot();
  let active: Lineages | undefined;
  const { store, base } = context;
  let view: Unfold | undefined;
  let request = 0;
  let next: ViewState['finds'] = null;
  let orbit: ViewState['finds'] = null;
  function onPlanet() {
    orbit = store.get().finds;
  }
  const failed = reportFailure(context);
  function render(state: ViewState) {
    const ticket = ++request;
    const ma = key(state),
      finds = state.finds;
    if (!globe || !finds || ma === null) {
      view?.clear();
      next = null;
      orbit = null;
      return;
    }
    const open = next === finds;
    // A new import may resolve after the next slider event, even when its module
    // is cached. Draw every seek through the already mounted tree immediately.
    if (view && active?.id === finds.group) {
      next = null;
      view.show(active, finds, ma, open);
      return;
    }
    Promise.all([import('./unfold'), load(finds.group)]).then(
      ([module, lines]) => {
        if (ticket !== request) return;
        view ??= module.unfoldTree(root, globe, store, hold, onPlanet, base, context);
        active = lines;
        next = null;
        view.show(lines, finds, ma, open);
      },
      (error: unknown) => {
        if (ticket !== request) return;
        view?.clear();
        failed(error);
      },
    );
  }
  function unfold(group: LineageGroup, genus: string, where: Place) {
    const { ma } = store.get();
    if (ma === null || !globe) return;
    const ticket = ++request;
    hold();
    load(group).then((lines) => {
      const current = store.get();
      if (ticket !== request || ma !== current.ma || !available(current)) return;
      next = match(lines, genus, ma, where);
      if (!next) {
        context.notify('No mapped ' + genus + ' finds in this interval.');
        return;
      }
      document.querySelector<HTMLDialogElement>('.atlas-sheet[open]')?.close();
      store.set({ ...layerTurned(current, 'fossils', true), finds: next });
    }, failed);
  }
  // After fitting Earth, Life reopens the same tree even in an interval
  // with no pin to pull. A different selection resumes ordinary browsing.
  function resume() {
    const state = store.get();
    if (!orbit || state.finds !== orbit || key(state) === null) return false;
    next = orbit;
    render(state);
    return true;
  }
  return { root, key, render, unfold, resume };
}
