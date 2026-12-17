import { visitLife } from '../lifeJourney';
import { loadFossils, type Fossils } from '../../data/fossils';
import { roundMa } from '../../deepTime/scale';
import { TRACKS, type Track, type Comparison } from '../../state/comparison';
import { storyBegins } from '../../state/stories';
import { layerTurned, type Layer, type ViewState } from '../../state/viewState';
import { barWindow } from '../../ui/deepBarModel';
import { element } from '../../ui/dom';
import type { TimelineRecord } from '../feature';
import type { LifeContext } from './index';
import { drawTracks, type RecordAt, type Actions } from './comparisonView';

export function beginComparison(
  context: LifeContext,
  end: (s: ViewState) => ViewState,
  preset: 'grass' | 'boundary',
): void {
  const { store, deepTime } = context;
  const tracks: Track[] = preset === 'grass' ? ['horses', 'grasslands'] : ['dinosaurs', 'mammals'];
  deepTime.stopPlay();
  deepTime.enterDeepTime(preset === 'grass' ? 18.5 : 66, 'all');
  store.set((state) => {
    let next = storyBegins(
      end(state),
      'life',
      (context.stories ?? []).map((story) => story.layer),
    );
    for (const track of tracks) if (track !== 'mammals') next = layerTurned(next, track, true);
    return {
      ...next,
      comparison: { tracks, selected: null },
      deepWindow: preset === 'grass' ? { oldest: 60, youngest: 0 } : { oldest: 80, youngest: 55 },
    };
  });
}

// Use the same half-open age bins as fossilsAt. No interpolation across empty steps.
export function mammalRecords(data: Fossils): RecordAt[] {
  const totals = new Map<number, number>();
  for (const [ma, , , count] of data.groups.find((group) => group.id === 'mammals')?.counts ?? []) {
    totals.set(ma, (totals.get(ma) ?? 0) + count);
  }
  return [...totals]
    .sort(([a], [b]) => b - a)
    .map(([to, count]) => ({
      id: 'bin-' + String(to),
      ma: to + data.stepMa / 2,
      from: to + data.stepMa,
      to,
      title: `${count.toLocaleString('en')} mammal occurrences`,
      place: 'Worldwide · Paleobiology Database · recorded finds, not population size',
    }));
}

type Data = Map<string, readonly RecordAt[] | null>;
function recordsFor(context: LifeContext, refresh: () => void) {
  const data: Data = new Map();
  let loading = false;
  function request() {
    if (loading || data.has('mammals')) return;
    loading = true;
    void loadFossils(context.base + 'data/fossils.json', context.fetchJson)
      .then(
        (file) => {
          data.set('mammals', mammalRecords(file));
        },
        () => {
          data.set('mammals', null);
          context.notify('Could not load mammal fossil counts.', () => {
            data.delete('mammals');
            request();
          });
        },
      )
      .finally(() => {
        loading = false;
        refresh();
      });
  }
  return {
    data,
    request,
    report: (layer: Layer, records: readonly TimelineRecord[] | null) => {
      if (data.get(layer) === records) return;
      data.set(layer, records);
      if (context.store.get().comparison?.tracks.some((track) => track === layer) === true)
        refresh();
    },
  };
}

function actionsFor(context: LifeContext): Actions {
  const { store, deepTime } = context;
  function change(update: (state: ViewState, c: Comparison) => ViewState) {
    deepTime.stopPlay();
    store.set((state) => (state.comparison ? update(state, state.comparison) : state));
  }
  return {
    choose(track, record) {
      change((state, c) => {
        const ma = roundMa(record.ma);
        return {
          ...state,
          ma,
          deepWindow: barWindow(state.deepWindow, 540, ma),
          comparison: { ...c, selected: { track, id: record.id } },
        };
      });
    },
    move(track, by) {
      change((state, c) => {
        const tracks = [...c.tracks];
        const i = tracks.indexOf(track);
        tracks.splice(i, 1);
        tracks.splice(i + by, 0, track);
        return { ...state, comparison: { ...c, tracks } };
      });
    },
    remove(track) {
      change((state, c) => {
        const tracks = c.tracks.filter((t) => t !== track);
        const next = track === 'mammals' ? state : layerTurned(state, track, false);
        return {
          ...next,
          comparison: tracks.length
            ? { tracks, selected: c.selected?.track === track ? null : c.selected }
            : null,
        };
      });
    },
    add(track) {
      change((state, c) => {
        const next = track === 'mammals' ? state : layerTurned(state, track, true);
        return {
          ...next,
          comparison: { ...c, tracks: [...c.tracks.filter((t) => t !== track), track] },
        };
      });
    },
    boundary() {
      change((state, c) => ({ ...state, ma: 66, comparison: { ...c, selected: null } }));
    },
    finish() {
      change((state) => ({ ...state, comparison: null }));
    },
  };
}

function visibleTracks(state: ViewState): Track[] {
  return state.comparison?.tracks.filter((t) => t === 'mammals' || state.layers.has(t)) ?? [];
}

export function createComparison(context: LifeContext): {
  render: (state: ViewState) => void;
  report: (layer: Layer, records: readonly TimelineRecord[] | null) => void;
} {
  const slot = context.deepTime.chartSlot;
  const root = element('section', {
    class: 'life-comparison',
    'aria-label': 'Shared timeline',
    hidden: '',
  });
  const names = new Map<string, string>((context.stories ?? []).map((s) => [s.layer, s.title]));
  names.set('mammals', 'Mammal fossil counts');
  names.set('horses', 'Horses');
  const actions = actionsFor(context);
  let key = '';
  let lastSelected: Comparison['selected'] = null;
  let cursor: ((ma: number) => void) | undefined;
  const expanded = new Set<Track>();
  const records = recordsFor(context, () => {
    key = '';
    render(context.store.get());
  });
  function render(state: ViewState) {
    if (!slot) return;
    const { comparison, ma } = state;
    const tracks = visibleTracks(state);
    if (
      !comparison ||
      ma === null ||
      state.mode !== 'globe' ||
      state.deepScale !== 'all' ||
      !tracks.length
    ) {
      if (root.hidden === false) {
        root.hidden = true;
        slot.classList.remove('is-comparing');
        key = '';
        lastSelected = null;
        expanded.clear();
      }
      return;
    }
    if (!root.parentNode) slot.prepend(root);
    root.hidden = false;
    slot.classList.add('is-comparing');
    if (tracks.includes('mammals')) records.request();
    const span = barWindow(state.deepWindow, 540, ma);
    const next = JSON.stringify([tracks, comparison.selected, span]);
    if (next !== key) {
      key = next;
      const selected = comparison.selected;
      if (selected && selected !== lastSelected) {
        if (!state.lineages) visitLife(tracks.map((t) => names.get(t) ?? t).join(' + '));
        expanded.add(selected.track);
      }
      lastSelected = selected;
      const available = TRACKS.filter((t) => !tracks.includes(t) && names.has(t));
      cursor = drawTracks(
        root,
        { tracks, selected, span, names, available, expanded, data: records.data },
        actions,
      );
    }
    cursor?.(ma);
  }
  return { render, report: records.report };
}
