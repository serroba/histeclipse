/**
 * A destination's link with every other story ended (#1612): no animal's story told beside it,
 * and no story layer on (the feathers', the flowers', the trees') unless the destination names
 * it. One story owns the page at a time; see `state/stories.ts` for the stories' own side.
 */

import type { Layer } from '../layers/layers';
import { subjectQuery } from './subjects';

/** `query` without an animal's story, nor the story layers `view` does not name. */
export function storyless(query: string, storyLayers: readonly string[], view: string): string {
  const params = new URLSearchParams(query);
  params.delete('life');
  params.delete('compare');
  const named = new Set((new URLSearchParams(view).get('layers') ?? '').split(','));
  const layers = (params.get('layers') ?? '')
    .split(',')
    .filter((layer) => layer !== '' && (named.has(layer) || !storyLayers.includes(layer)));
  if (params.has('layers')) params.set('layers', layers.join(','));
  return params.toString().replaceAll('%2C', ',').replaceAll('%3A', ':');
}

/**
 * The link picking a subject gives: a story of life (#2246) begins as Life begins one, the
 * destination, the investigation and every other story ended; any other layer joins the view.
 */
export function subjectOpened(
  layer: Layer,
  current: string,
  storyLayers: readonly Layer[],
): string {
  const query = subjectQuery(layer, current);
  if (!storyLayers.includes(layer)) return query;
  const params = new URLSearchParams(query);
  params.delete('explore');
  params.delete('investigation');
  return storyless(params.toString(), storyLayers, `layers=${layer}`);
}
