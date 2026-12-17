/**
 * A destination's link with every other story ended (#1612): no animal's story told beside it,
 * and no story layer on (the feathers', the flowers', the trees') unless the destination names
 * it. One story owns the page at a time; see `state/stories.ts` for the stories' own side.
 */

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
