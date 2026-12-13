/**
 * "What DNA says", in a story's panel: for each study, the moments it states, each a way to
 * its time, and what it says that has no one date. Beside the fossils, not instead of them.
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { stepOf, type SpreadLineage, type SpreadMoment } from './lifeSpread';
import { button } from './panelParts';

const INTRO =
  'The fossils above are where its kinds were found. Family trees built from living animals’ DNA, and dated, say where its line arose and when its branches left: each study is told apart, as they date the same branch differently.';

function when(ma: number): string {
  return `${String(ma)} million years ago`;
}

/** Where to turn the globe for a moment: the land reached, else where it happened. */
function whereOf(moment: SpreadMoment): { latitude: number; longitude: number } | null {
  const place = moment.to[0]?.place ?? moment.place;
  return place === null ? null : { latitude: place[0], longitude: place[1] };
}

/** The lineage's spread: a heading, a word on what it is, and each view with its moments. */
export function spreadSection(
  lineage: SpreadLineage,
  goTo: (ma: number, where: { latitude: number; longitude: number } | null) => void,
): HTMLElement[] {
  return [
    element('h3', {}, 'What DNA says'),
    element('p', { class: 'life-spread-title' }, lineage.title),
    element('p', { class: 'life-note' }, INTRO),
    ...lineage.views.map((view) =>
      element(
        'section',
        { class: 'life-spread-view' },
        element('h4', {}, ...citedText(view.name)),
        element('p', { class: 'life-note' }, ...citedText(view.how)),
        element(
          'ol',
          { class: 'life-chapters life-spread-moments' },
          ...view.moments.map((moment) => {
            const go = button('life-chapter', '', () => {
              goTo(moment.ma, whereOf(moment));
            });
            go.append(
              element('span', { class: 'life-chapter-title' }, moment.title),
              element(
                'span',
                { class: 'life-chapter-text' },
                moment.to.length === 0
                  ? moment.text
                  : `${moment.text} Drawn on the globe at ${when(moment.ma)}.`,
              ),
            );
            return element('li', { 'data-ma': String(moment.ma) }, go);
          }),
        ),
        ...(view.notes.length === 0
          ? []
          : [
              element(
                'ul',
                { class: 'life-spread-notes' },
                ...view.notes.map((note) => element('li', {}, ...citedText(note))),
              ),
            ]),
      ),
    ),
  ];
}

/** Mark each moment of the spread as past, now or to come at a moment's step. */
export function markSpread(root: HTMLElement, ma: number | null, stepMa: number): void {
  for (const item of root.querySelectorAll('.life-spread-moments > li')) {
    const step = stepOf(Number(item.getAttribute('data-ma')), stepMa);
    const now = ma === null ? null : stepOf(ma, stepMa);
    item.classList.toggle('is-past', now !== null && step > now);
    item.classList.toggle('is-now', now !== null && step === now);
  }
}
