/**
 * Trees (#1602), in deep time: a marker to tap for each find, coloured by its branch of the tree
 * family, `tree:<id>` when picked; they drift with their plates. Drawn as every story's finds are
 * (`ui/storyFinds.ts`): `globe.addLayer(treeMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { TreeFind } from './finds';
import { findClass } from './view';
import './trees.css';

export const treeMarksLayer = findMarksLayer<TreeFind>({
  className: 'tree-marks',
  countKey: 'trees',
  picks: 'tree',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `tree-mark ${findClass(find)}`,
});
