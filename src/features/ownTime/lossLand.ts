/**
 * What an extinction took on land (#1483): a short list under its gauge, beside the sea's counts,
 * each row a group a study counted, the share it lost as that study says it, where it was counted
 * and whose figure it is. The land's record is patchy and mostly regional, so no row stands for
 * the whole world unless its study does; where studies disagree, each is a row of its own and the
 * words below say what is argued.
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';

/** One study's count of a group on land. */
interface LandLoss {
  /** The group counted: "Lizards and snakes". */
  readonly what: string;
  /** The share lost, lowest and highest, 0–1, drawn as a bar; none where the study gives no share. */
  readonly lost?: readonly [number, number];
  /** The loss as the study says it: "83% of species". */
  readonly said: string;
  /** Where it was counted: "western North America". */
  readonly where: string;
  readonly whose: string;
}

export interface LossLand {
  readonly title: string;
  readonly rows: readonly LandLoss[];
  /** What the rows can and cannot say, and where the studies disagree. */
  readonly says: string;
}

/** "Lizards and snakes: 83% of species, western North America (Longrich et al. 2012)", the study a link. */
function landText({ what, said, where, whose }: LandLoss): (string | Node)[] {
  return [`${what}: ${said}, ${where} (`, ...citedText(whose), ')'];
}

/** The share lost as a bar, the range lighter. No share, no bar: an empty one would read as none lost. */
function track([low, high]: readonly [number, number]): HTMLElement {
  const sure = element('span', { class: 'loss-land-sure' });
  const maybe = element('span', { class: 'loss-land-maybe' });
  sure.style.width = `${String(100 * low)}%`;
  maybe.style.width = `${String(100 * (high - low))}%`;
  return element('span', { class: 'loss-land-track', 'aria-hidden': 'true' }, sure, maybe);
}

/** The list for `land`. */
export function landView(land: LossLand): HTMLElement {
  const rows = land.rows.map((row) =>
    element(
      'li',
      { class: 'loss-land' },
      element('span', { class: 'loss-land-text' }, ...landText(row)),
      ...(row.lost === undefined ? [] : [track(row.lost)]),
    ),
  );
  return element(
    'figure',
    { class: 'loss-lands' },
    element('figcaption', { class: 'loss-history-title' }, land.title),
    element('ul', { class: 'loss-land-list' }, ...rows),
    element('p', { class: 'loss-land-says' }, ...citedText(land.says)),
  );
}
