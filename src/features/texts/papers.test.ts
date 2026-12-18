import { describe, expect, it } from 'vitest';
import data from '../../../public/data/passages.json';
import { loadPassages } from '../../text/passages';
import { parseViewState } from '../../state/url';
import { periodAt } from '../../deepTime/periods';
import { paperIndex } from './papers';

const { passages } = await loadPassages('passages.json', () =>
  Promise.resolve(new Response(JSON.stringify(data))),
);
const find = paperIndex(passages);
describe('Paper destinations', () => {
  it('links period-specific evidence at a time inside its period', () => {
    const view = find('Alexander 2012')
      .flatMap((p) => p.destinations)
      .find((d) => d.label.includes('Hadean'))?.anchor.view;
    const { state } = parseViewState(view ?? '', new Date());
    expect(state.why).toBe('deep-evidence');
    expect(periodAt(state.ma ?? 0)?.name).toBe('Hadean');
  });
  it('distinguishes further reading from direct evidence', () => {
    expect(find('Bova 2021').flatMap((p) => p.destinations.map((d) => d.label))).toContain(
      'Planetary boundaries · Further reading',
    );
  });
  it('keeps a planet’s different uses of the same reference together', () => {
    const target = find('Teng 2023')
      .flatMap((p) => p.destinations)
      .find((d) => d.label === '11 Com b · Orbit, Star');
    expect(parseViewState(target?.anchor.view ?? '', new Date()).state.exo).toBe('60202~11 Com b');
  });
});
