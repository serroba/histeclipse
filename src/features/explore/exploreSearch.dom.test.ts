// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { DESTINATIONS } from '../../explore/destinations';
import { parseViewState } from '../../state/url';
import type { Investigation } from '../../state/viewState';
import { mountExplore } from '.';

function setup() {
  const query = vi.fn<(change: (current: string) => string) => void>();
  const pick = vi.fn();
  const investigation = vi.fn<(input: Investigation) => void>();
  const exoplanets = vi.fn();
  const cosmos = vi.fn();
  const part = mountExplore({
    insideEarth: vi.fn(),
    pick,
    opener: { anchor: vi.fn(), query },
    search: { open: vi.fn() },
    famous: document.createElement('button'),
    animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
    investigation,
    exoplanets,
    cosmos,
  });
  document.body.replaceChildren(part.button, ...part.dialogs);
  const next = (text: string) => {
    part.discover(text)[0]?.open();
    const change = query.mock.lastCall?.[0];
    return new URLSearchParams(change?.('t=2026-01-01T12:00Z&life=mammals:1:2&layers=feathers'));
  };
  return { part, find: part.discover, next, investigation, exoplanets, cosmos, pick };
}

it('finds the same guided questions by their wording, replacing any previous story', () => {
  const { find, next, pick } = setup();
  expect(find('Is a chicken a dinosaur?')[0]?.label).toBe('Birds and dinosaurs');
  const tree = next('Who were T. rex’s relatives?');
  expect(parseViewState(tree.toString(), new Date()).state.lineages).toMatchObject({
    group: 'dinosaurs',
    pick: 38613,
    depth: true,
  });
  const mammoth = next('Where did mammoths live?');
  expect(mammoth.get('life')).toBe('mammals:157625:43266');
  expect(mammoth.get('layers')).not.toContain('feathers');
  const tooth = next('What can a horse tooth tell us?');
  expect(tooth.get('layers')).toBe('horses');
  expect(tooth.has('life')).toBe(false);
  expect(pick).toHaveBeenCalledWith('horse:merychippus-primus-sheep-creek');
  expect(next('Did Earth freeze over?').get('ma')).toBe('700');
  expect(pick).toHaveBeenLastCalledWith('snowball:franklin');
  expect(next('Who was in a family 6,700 years ago?').get('layers')).toBe('genomes');
  expect(pick).toHaveBeenLastCalledWith('genome:story:gurgy');
  expect(next('Did husbands once move in with their wives’ families?').get('t')).toMatch(/^-0049-/);
  expect(pick).toHaveBeenLastCalledWith('genome:story:winterborne-kingston');
  expect(next('Can neighbours live alike but have different ancestors?').get('t')).toMatch(
    /^0730-/,
  );
  expect(pick).toHaveBeenLastCalledWith('genome:story:avar-neighbours');
  expect(next('Did plague end a farming community 5,000 years ago?').get('t')).toMatch(/^-2999-/);
  expect(pick).toHaveBeenLastCalledWith('genome:story:fralsegarden');
  expect(next('Did mothers decide your place in a tomb 5,700 years ago?').get('t')).toMatch(
    /^-3649-/,
  );
  expect(pick).toHaveBeenLastCalledWith('genome:story:hazleton-north');
  expect(next('Who were the 15 people buried together 4,900 years ago?').get('t')).toMatch(
    /^-2869-/,
  );
  expect(pick).toHaveBeenLastCalledWith('genome:story:koszyce');
  expect(next('Where did the families of a Swahili town come from?').get('t')).toMatch(/^1500-/);
  expect(pick).toHaveBeenLastCalledWith('genome:story:mtwapa');
  expect(next('Who was buried beneath your floor 8,500 years ago?').get('t')).toMatch(/^-6549-/);
  expect(pick).toHaveBeenLastCalledWith('genome:story:catalhoyuk');
  expect(next('Why did hundreds of people die at a lake in the Himalayas?').get('t')).toMatch(
    /^0800-/,
  );
  expect(pick).toHaveBeenLastCalledWith('genome:story:roopkund');
  expect(next('Why did one community on the Nile have two cemeteries?').get('t')).toMatch(/^0800-/);
  expect(pick).toHaveBeenLastCalledWith('genome:story:kulubnarti');
  expect(next('Who lived in the Caribbean before Columbus?').get('t')).toMatch(/^1100-/);
  expect(pick).toHaveBeenLastCalledWith('genome:story:la-caleta');
  expect(
    next('Who was laid to rest in giant wooden coffins in Thailand’s caves?').get('t'),
  ).toMatch(/^0330-/);
  expect(pick).toHaveBeenLastCalledWith('genome:story:log-coffins');
  expect(next('Could an eclipse stop a battle?').get('explore')).toBe('eclipse-of-thales');
});

it('goes straight to the gas stream by either name or by what the reader remembers', () => {
  const { find, next } = setup();
  for (const words of [
    'V616',
    'V616 Monocerotis',
    'A0620−00',
    'A0620-00',
    'How does a black hole eat a star?',
    'black hole eating a star',
    'black hole gradually eating its orbiting star',
    'black hole feeding on a star',
    'gas stream',
    'donor star',
    'Roche lobe',
    'accretion disk',
    'accretion disc',
  ]) {
    expect(find(words)[0]?.label, words).toBe('Watch a black hole feed on a star');
  }
  const stream = next('black hole eating a star');
  expect(stream.get('galactic')).toBe('v616-mon');
  expect(stream.get('hole')).toBe('v616-mon');
  expect(next('black hole winds').get('outflow')).toBe('padma');
});

it('starts each topic with distinct questions and keeps the bird journey under Life', () => {
  const { part } = setup();
  part.button.click();
  for (const tab of part.dialog.querySelectorAll<HTMLButtonElement>('[role="tab"]')) {
    tab.click();
    const starts = [...part.dialog.querySelectorAll('.explore-start')];
    expect(starts.length).toBeGreaterThanOrEqual(3);
    expect(starts.some((button) => button.textContent.includes('chicken'))).toBe(
      tab.textContent === 'Life',
    );
    for (const row of starts) {
      const question = row.getAttribute('aria-label') ?? '';
      expect(question.endsWith('?')).toBe(true);
      expect(part.dialog.textContent.split(question)).toHaveLength(2);
    }
  }
});

it('opens every named Explore destination and keeps layers separate from dated journeys', () => {
  const { part, find, next, exoplanets, cosmos } = setup();
  for (const item of DESTINATIONS) expect(next(item.label).get('explore')).toBe(item.id);
  part.button.click();
  const fossil = next('Tyrannosaurus');
  expect(part.dialog.open).toBe(false);
  expect(fossil.get('finds')).toBe('dinosaurs:38613');
  expect(fossil.has('life')).toBe(false);
  expect(find('why did the dinosaurs die out?')[0]?.label).toContain('T. rex');
  expect(find('dinosaurs')[0]?.label).toContain('T. rex');
  expect(find('How do the continents move?')[0]?.label).toBe('Moving continents');
  expect(find('T rex')[0]?.detail).toBe('70 million years ago');
  expect(find('Chicxulub')[0]?.detail).toBe('66 million years ago');
  expect(next('Chicxulub').get('ma')).toBe('66');
  expect(next('Mass extinctions').get('ma')).toBe('251.9');
  expect(find('ozone hole')).toHaveLength(1);
  expect(find('Sediment cores')[0]?.detail).toBe('Show layer');
  expect(find('Feathered animals')[0]?.detail).toBe('Show story');
  find('exoplanets')[0]?.open();
  expect(exoplanets).toHaveBeenCalledOnce();
  find('cosmic expansion')[0]?.open();
  expect(cosmos).toHaveBeenCalledOnce();
  find('cosmic web')[0]?.open();
  expect(cosmos).toHaveBeenLastCalledWith('desi');
});

it('keeps the return to a fossil on a restored impact and releases it when changing subjects', () => {
  const { next, part } = setup();
  const show = (name: string) => {
    part.show(parseViewState(next(name).toString(), new Date()).state);
  };
  const journey = part.context.querySelector<HTMLElement>('.dinosaur-journey');
  history.replaceState({ fromFossil: true, choiceReturn: 17 }, '');
  try {
    show('Chicxulub');
    expect(journey?.hidden).toBe(false);
    expect(journey?.textContent).toContain('Back to fossil');
    show('Mass extinctions');
    expect(journey?.hidden).toBe(true);
  } finally {
    history.replaceState(null, '');
  }
});

it('offers the paired skies, the timelines and the tablet through the existing investigation views', () => {
  const { find, investigation } = setup();
  expect(find('herod')).toHaveLength(2);
  expect(find('King Herod eclipse')[0]?.label).toContain('Compare');
  find('Herod')[0]?.open();
  find('Passover')[0]?.open();
  find('VAT 4956')[0]?.open();
  find('VAT4956')[1]?.open();
  expect(investigation.mock.calls.map(([{ id, view, chapter }]) => [id, view, chapter])).toEqual([
    ['herod', 'compare', undefined],
    ['herod', 'days', undefined],
    ['jerusalem', 'compare', undefined],
    ['jerusalem', 'evidence', 'tablet'],
  ]);
  expect(find('β Virginis')[0]?.label).toContain('Babylon');
  expect(find('Which eclipse came before Herod’s death?')[0]?.label).toContain('Compare');
});

it.each([
  ['industrial revolution', 'industrial-energy', 'societies', '1800,1969'],
  ['Rome fuel', 'rome-fuel', 'societies', '-60,200'],
  ['power per person', 'denmark-energy', 'countries', '1990,2024'],
  ['compare countries', 'compare-energy', 'societies', '1990,2024'],
  ['energy spikes', 'energy-spikes', 'societies', '1990,2024'],
  ['energy coverage', 'energy-coverage', 'societies', '1990,2024'],
  ['fuel mix', 'world-fuel-mix', 'planet', '1965,2025'],
])('opens %s in its own time and place', (question, id, view, window) => {
  const { next } = setup();
  const result = next(question);
  expect(result.get('explore')).toBe(id);
  expect(result.get('energyView')).toBe(view);
  expect(result.get('yw')).toBe(window);
  expect(result.get('projection')).toBe('globe');
  expect(result.get('cam')).toBeTruthy();
});

it('finds the distant galaxies by what they show, and flies out to them in the view', () => {
  const { find, pick } = setup();
  for (const text of ['redshift', 'quasars']) expect(find(text)[0]?.label).toBe('Distant galaxies');
  find('redshift')[0]?.open();
  expect(pick).toHaveBeenCalledExactlyOnceWith('galaxy:distant');
  expect(document.querySelector('dialog[open]')).toBeNull();
});
