import { aliveAt } from '../../data/lineages';
import { elementAt } from '../../util/arrays';
import type { Loaded, Moment } from './lineagesTree';

/** Projection changes can redraw before the clock updates. Cache only for the same tree and age. */
export function livingGenera(): (data: Loaded, at: number) => readonly number[] {
  let membership: Pick<Moment, 'data' | 'at' | 'living'> | undefined;
  return (data: Loaded, at: number) => {
    if (membership?.data !== data || membership.at !== at) {
      const living = data.genera.filter((index) =>
        aliveAt(elementAt(data.lineages.nodes, index), at),
      );
      membership = { data, at, living };
    }
    return membership.living;
  };
}
