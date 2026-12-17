import type { Param } from './slice';
import { oneOf } from './slice';

// These stories can share the 540 Ma plate reconstruction. Mammals is a PBDB aggregate.
export const TRACKS = [
  'horses',
  'grasslands',
  'dinosaurs',
  'mammals',
  'synapsids',
  'feathers',
  'flight',
  'flowers',
  'trees',
  'tetrapods',
  'seaReturns',
  'reefs',
  'apes',
] as const;
export type Track = (typeof TRACKS)[number];
export interface Comparison {
  readonly tracks: readonly Track[];
  readonly selected: { readonly track: Track; readonly id: string } | null;
}

export const comparisonParam: Param<Comparison | null> = {
  key: 'compare',
  parse(raw) {
    const [order = '', track, id, extra] = raw.split(':');
    const tracks = order.split(',').map((name) => oneOf(name, TRACKS, 'story'));
    if (new Set(tracks).size !== tracks.length) throw new Error('expected distinct stories');
    if (track === undefined) return { tracks, selected: null };
    if (extra !== undefined || id === undefined || !/^[a-z0-9-]{1,120}$/i.test(id))
      throw new Error('expected a story find');
    return { tracks, selected: { track: oneOf(track, tracks, 'selected story'), id } };
  },
  format(value) {
    if (!value) return null;
    const { tracks, selected } = value;
    return tracks.join(',') + (selected ? `:${selected.track}:${selected.id}` : '');
  },
};
