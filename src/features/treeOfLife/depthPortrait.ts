import type { Lineages } from '../../data/lineages';
import { elementAt } from '../../util/arrays';
import { element } from '../../ui/dom';
import { lineageSilhouette } from './fossilPortrait';
import { rankWord } from './lineagesWords';

export function portrait(tree: Lineages, index: number): HTMLElement {
  const node = elementAt(tree.nodes, index);
  const art = lineageSilhouette(tree, index);
  if (!art) return element('strong', {}, node.name);
  return element(
    'div',
    { class: 'depth-portrait' },
    art.svg,
    element(
      'div',
      {},
      element('strong', {}, node.name),
      element(
        'small',
        {},
        rankWord(node.rank) + ' · ' + String(node.first) + '–' + String(node.last) + ' Ma',
      ),
      element('small', {}, art.name + ' silhouette'),
    ),
  );
}
