/**
 * The distance beside the zoom's knob, for the names past the Galaxy to keep clear of (#2451).
 * Those are laid out by their own skies and not by the names' board, whose rule already keeps
 * the Galaxy's names off it (#2431).
 */

import type { Box } from '../../globe/spaceFrame';
import { boxSeen } from './nameBoard';

/** Where the distance is written over `container`, in its own px: one box, or none. */
export function distanceBeside(container: HTMLElement): readonly Box[] {
  const reading = container.ownerDocument.querySelector<HTMLElement>('.zoom-reading');
  if (reading === null) return [];
  const box = boxSeen(reading, container.getBoundingClientRect());
  return box === null ? [] : [box];
}
