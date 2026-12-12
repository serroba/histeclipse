/**
 * Where a compass pointed in deep time: magnetic north at the north pole, or the south when the
 * field was reversed; when it reversed too often to say, a note at the north pole instead. Labels
 * on the spin axis, shown with it. A layer on the globe's host (#379).
 */

import type { MagneticNorth } from '../../deepTime/earthState';
import { AXIS_LABEL_AT, axisLabel } from '../../globe/earthMarks';
import type { LayerFactory } from '../../globe/layerHost';

/** Each label, at its pole: a line beyond the pole's own. */
const LABELS = {
  north: ['Magnetic north', AXIS_LABEL_AT],
  south: ['Magnetic north', -AXIS_LABEL_AT],
  either: ['Magnetic north: either pole, reversing often', AXIS_LABEL_AT],
} as const;

/** The pole a compass pointed to; null when not known (or not in deep time). */
export const magneticNorthLayer: LayerFactory<MagneticNorth | null> = (host) => {
  const labels = new Map(
    Object.entries(LABELS).map(([where, [text, y]]) => {
      const label = axisLabel(text, y, 'rgba(255, 150, 120, 0.95)', 0.6);
      label.visible = false;
      host.spinAxis.add(label);
      return [where, label] as const;
    }),
  );
  return {
    update(where) {
      for (const [key, label] of labels) label.visible = key === where;
      host.container.dataset['magneticNorth'] = where ?? 'unknown';
      host.requestRender();
    },
  };
};
