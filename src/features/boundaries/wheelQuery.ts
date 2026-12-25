/**
 * From the boundaries' story to their wheel beside the globe (#2245): an explicit step to where
 * they are assessed, so it goes to today where the year shown has no assessment.
 */

import { subjectQuery } from '../../explore/subjects';
import type { GlobeCamera } from '../../state/viewState';
import { assessmentIn } from './wheelModel';

/**
 * The reader's link with the wheel beside the globe, over Earth, in a year it is assessed for;
 * seen from `camera`, where the story had the globe and that is the reader's own.
 */
export function wheelQuery(current: string, camera: GlobeCamera | null = null): string {
  const link = new URLSearchParams(current);
  if (camera !== null) {
    const { target, distance } = camera;
    link.set('cam', [target.latitude, target.longitude, distance].join(','));
  }
  const params = new URLSearchParams(subjectQuery('boundaries', link.toString()));
  const year = Number.parseInt(params.get('t') ?? '', 10);
  // Without a moment, a link opens today; an eclipse picked is of the moment left.
  if (!Number.isNaN(year) && assessmentIn(year) === null)
    for (const key of ['t', 'cal', 'yw', 'sel']) params.delete(key);
  return params.toString().replaceAll('%2C', ',').replaceAll('%3A', ':');
}
