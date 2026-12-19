import { DESTINATIONS, TOPICS, type Destination } from '../../explore/destinations';
import { discoverySearch, type Discover, type Discovery } from '../../explore/discoveries';
import { frameWords } from '../../explore/frame';
import { subjectsIn } from '../../explore/subjects';
import { formatMa } from '../../time/format';
import type { ExploreActions, ExploreEntry } from './explorePanel';

function when(destination: Destination): string {
  const ma = new URLSearchParams(destination.view).get('ma');
  return ma === null ? frameWords(destination.frame) : formatMa(Number(ma));
}

/** A named search can lead straight into a comparison, skipping the observer's first stop. */
function starts(entry: ExploreEntry): readonly Discovery[] {
  const [first, ...others] = entry.shortcuts ?? [];
  if (!first) return [{ label: entry.label, terms: entry.questions, open: entry.open }];
  return [
    { ...first, terms: [entry.label, ...entry.questions, ...(first.terms ?? [])] },
    ...others,
  ];
}

/** Share Explore's navigation, including its history steps and specialist clocks. */
export function exploreSearch(
  actions: Required<Pick<ExploreActions, 'entries' | 'onSubject' | 'onDestination'>>,
  panel: HTMLDialogElement,
): Discover {
  return discoverySearch(() => {
    const views: Discovery[] = DESTINATIONS.map((destination) => ({
      label: destination.label,
      detail: when(destination),
      terms: [...destination.questions, ...(destination.searchTerms ?? [])],
      open: () => {
        actions.onDestination(destination);
      },
    }));
    views.push(...actions.entries.flatMap(starts));
    const names = new Set(views.map((view) => view.label));
    for (const { label, layer } of TOPICS.flatMap(subjectsIn)) {
      if (names.has(label)) continue;
      views.push({
        label,
        detail: 'Show layer',
        open: () => {
          actions.onSubject(layer);
        },
      });
    }
    return views.map((view) => ({
      ...view,
      open() {
        if (panel.open) panel.close();
        view.open();
      },
    }));
  });
}
