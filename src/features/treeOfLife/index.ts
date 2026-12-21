/** Life through time (#358) loads its sheet and fossil groups on demand. */
import { fossilEntry, type EntryGlobe } from './fossilEntry';
import { earthLife, type Handoff } from './perspective';

import { loadLineages, type LineageGroup, type Lineages, type Place } from '../../data/lineages';
import type { FossilFinds, LineagesView } from '../../state/viewState';
import { lazySheet, type LazySheet } from '../../ui/lazySheet';
import { errorMessage } from '../../util/errors';
import type { MountedPart, PartContext } from '../part';

export interface TreeOfLifePart extends MountedPart {
  readonly perspective: HTMLElement;
  readonly loadGroup: (group: LineageGroup) => Promise<Lineages>;
  readonly unfold: (group: LineageGroup, genus: string, where: Place) => void;
  /** Open a group's lines with a genus picked out by name, or the group if it has none such. */
  readonly openLineagesAt: (group: LineageGroup, genus: string) => void;
}

/** The ways to a genus (#309): its finds on the globe, or its line through time. */
function genusWays(
  context: PartContext,
  loadGroupLineages: (group: LineageGroup) => Promise<Lineages>,
): {
  readonly goToFinds: (ma: number, where: Place | null, finds: FossilFinds) => void;
  readonly openLineagesAt: (group: LineageGroup, genus: string) => void;
} {
  const { store } = context;

  /** Deep time at a moment, facing a place, with the fossils on and these finds ringed (#309). */
  function goToFinds(ma: number, where: Place | null, finds: FossilFinds): void {
    context.goToDeepTime(ma, 'fossils', where ?? store.get().camera.target);
    store.set((state) => ({ ...state, finds }));
  }

  function openLineagesAt(group: LineageGroup, genus: string): void {
    loadGroupLineages(group).then(
      (lineages) => {
        const pick = lineages.nodes.find((node) => node.name === genus)?.pbdb ?? null;
        if (pick === null)
          context.notify(
            `${genus} has no named branch in this fossil tree. Showing the whole group.`,
          );
        store.set((state) => ({
          ...state,
          lineages: {
            group,
            pick,
            ...(state.ma !== null && state.ma <= 540 ? { at: state.ma } : {}),
          },
        }));
      },
      (error: unknown) => {
        context.notify(`Could not load the lines through time: ${errorMessage(error)}`);
      },
    );
  }

  return { goToFinds, openLineagesAt };
}

/** Life through time's sheet, its code loaded the first time it shows (#220). */
function lazyLineagesSheet(
  context: PartContext,
  loadGroupLineages: (group: LineageGroup) => Promise<Lineages>,
  goToFinds: (ma: number, where: Place | null, finds: FossilFinds) => void,
  playback: Playback,
  failed: (error: unknown) => void,
  handoff: Handoff,
): LazySheet<LineagesView & { resume?: boolean }> {
  const { base, store } = context;
  return lazySheet<LineagesView & { resume?: boolean }>(
    () =>
      import('./lineagesSheet').then(({ createLineagesSheet }) =>
        createLineagesSheet(
          (lineages) => {
            store.set((state) => ({ ...state, lineages }));
          },
          loadGroupLineages,
          (ma) => `${base}data/paleodem/${String(ma)}.png`,
          (ma, where, finds, play) => {
            const { deepWindow, deepScale, finds: previous, ma: before } = store.get();
            const keepCamera =
              previous?.group === finds.group &&
              previous.pbdb === finds.pbdb &&
              before === ma &&
              store.get().lineages?.site === undefined;
            store.set((state) => ({ ...state, lineages: null }));
            goToFinds(ma, keepCamera ? null : where, finds);
            if (
              deepScale === 'all' &&
              deepWindow &&
              ma >= deepWindow.youngest &&
              ma <= deepWindow.oldest
            ) {
              store.set((state) => ({ ...state, deepWindow }));
            }
            if (play) playback()?.resume();
          },
          context.why('lineages', 'Life through time'),
          (ma) => {
            store.set((state) => ({
              ...state,
              lineages: null,
              life: null,
              finds: null,
              comparison: null,
            }));
            context.goToDeepTime(ma, 'snowball', store.get().camera.target, 'eons');
          },
          handoff,
          context,
        ),
      ),
    failed,
  );
}

type Playback = () => { hold(): boolean; resume(): void } | undefined;

export function mountTreeOfLife(
  context: PartContext,
  playback: Playback = () => undefined,
  globe?: EntryGlobe,
): TreeOfLifePart {
  const loadGroupLineages = groupLoader(context);
  const { goToFinds, openLineagesAt } = genusWays(context, loadGroupLineages);
  const failed = (error: unknown): void => {
    context.notify(`Could not load the sheet: ${errorMessage(error)}`);
  };
  const entry = fossilEntry(context, globe, loadGroupLineages, () => playback()?.hold());
  const handoff = earthLife(context, globe?.zoomTo.bind(globe), entry.resume);
  const lineagesSheet = lazyLineagesSheet(
    context,
    loadGroupLineages,
    goToFinds,
    playback,
    failed,
    handoff,
  );
  let open = false;

  return {
    perspective: handoff.root,
    loadGroup: loadGroupLineages,
    unfold: entry.unfold,
    watches: (state) => [
      state.lineages,
      state.ma === null,
      state.ma !== null && state.ma > 540,
      state.mode,
      state.deepScale,
      state.finds,
      entry.key(state),
    ],
    elements: [lineagesSheet.element, entry.root],
    render(state) {
      handoff.render(state);
      entry.render(state);
      const view = state.lineages;
      const moving = view !== null && !open && playback()?.hold() === true;
      open = view !== null;
      lineagesSheet.show(moving && view.at !== undefined ? { ...view, resume: true } : view);
    },
    openLineagesAt,
  };
}

function groupLoader({ base, fetchJson }: PartContext) {
  const lineagesLoading = new Map<LineageGroup, Promise<Lineages>>();
  return (group: LineageGroup): Promise<Lineages> => {
    let loading = lineagesLoading.get(group);
    if (loading === undefined) {
      loading = loadLineages(`${base}data/time-tree/${group}.json`, fetchJson);
      loading.catch(() => lineagesLoading.delete(group));
      lineagesLoading.set(group, loading);
    }
    return loading;
  };
}
