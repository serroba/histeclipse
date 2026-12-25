import { describe, expect, it } from 'vitest';

import { parseViewState, serializeViewState } from '../../state/url';
import { wheelQuery } from './wheelQuery';

const NOW = new Date('2026-12-25T12:00:00Z');
const at = (query: string) => parseViewState(query, NOW).state;
/** The view the wheel opens from the page's own link of `query`. */
const opened = (query: string) => at(wheelQuery(serializeViewState(at(query))));

describe('from the boundaries’ story to their wheel (#2245)', () => {
  it('keeps a year that is assessed, the place and the layers on', () => {
    const state = opened('t=2024-05-08T12:00&cam=20,-70,3&layers=ozone');
    expect(state.time.date.year).toBe(2024);
    expect(state.layers).toEqual(new Set(['ozone', 'boundaries']));
    expect(state.camera).toEqual(at('cam=20,-70,3').camera);
  });

  it('is seen from where the reader was, not where the story had the globe', () => {
    const { camera } = at('cam=20,-70,3');
    const link = serializeViewState(at('t=2026-05-08T12:00&cam=40,-35,6'));
    expect(at(wheelQuery(link, camera)).camera).toEqual(camera);
    expect(at(wheelQuery(link)).camera).toEqual(at('cam=40,-35,6').camera);
  });

  it('goes to today from a year with no assessment, and from deep time', () => {
    const past = opened('t=-1999-06-01T12:00&layers=empires');
    expect(past.time.date.year).toBe(2026);
    expect(past.layers.has('boundaries')).toBe(true);
    const deep = opened('ma=66&scale=all&t=1000-06-01T12:00');
    expect([deep.ma, deep.time.date.year]).toEqual([null, 2026]);
    // From the years ahead too: they have none.
    expect(opened('t=2050-06-01T12:00&layers=futures').time.date.year).toBe(2026);
  });
});
