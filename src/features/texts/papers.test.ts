import { describe, expect, it } from 'vitest';
import { passagesFile } from '../../util/passagesFile';
import { loadPassages } from '../../text/passages';
import { parseViewState } from '../../state/url';
import { periodAt } from '../../deepTime/periods';
import { paperIndex } from './papers';

const { passages } = await loadPassages('passages.json', () =>
  Promise.resolve(new Response(JSON.stringify(passagesFile()))),
);
const find = paperIndex(passages).papers;
describe('Paper destinations', () => {
  it('links the outflow measurements to the comparison, Keck and all four host galaxies', () => {
    const paper = find('Smethurst 2021').find((p) => p.id === 'source:smethurst2021');
    expect(paper?.url).toBe('https://doi.org/10.1093/mnras/stab2340');
    expect(paper?.destinations.find((d) => d.anchor.view.includes('outflow='))?.label).toBe(
      'Black hole winds',
    );
    const views = paper?.destinations.map((d) => d.anchor.view) ?? [];
    expect(views).toContainEqual(expect.stringContaining('outflow=padma'));
    expect(paper?.destinations.some((d) => d.label.includes('Keck Observatory'))).toBe(true);
    for (const id of ['harry', 'padma', 'neville', 'theodore']) {
      expect(views).toContain(`cosmos=famous-smethurst-${id}`);
    }
  });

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
      'Planetary boundaries',
    );
    expect(find('Thornalley 2018').flatMap((p) => p.destinations.map((d) => d.label))).toContain(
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
