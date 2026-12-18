// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { parseLineages, type Lineages, type Lineage } from '../../data/lineages';
import { citeHref } from '../../sources/cite';
import { SOURCES } from '../../sources/registry';
import { createLifeEvidence } from './nodeEvidence';

function read(url: string) {
  return readFileSync(url, 'utf8');
}

function find(tree: Lineages, name: string) {
  const node = tree.nodes.find((n) => n.name === name);
  if (!node) throw new Error(name);
  return node;
}

const dinosaurs = parseLineages(JSON.parse(read('public/data/time-tree/dinosaurs.json')));
const mammals = parseLineages(JSON.parse(read('public/data/time-tree/mammals.json')));
const lufeng = find(dinosaurs, 'Lufengosaurus');
const rex = find(dinosaurs, 'Tyrannosaurus');
const serve = (url: string) => Promise.resolve(new Response(read(url)));
const load = createLifeEvidence('public/', serve);
async function evidence(tree: Lineages, node: Lineage, ma: number, site?: number) {
  const view = await load(tree, node);
  view?.update(ma, site);
  return view?.root ?? null;
}

it('shares the Life photo, source, silhouette and credits for the selected dinosaur', async () => {
  const root = await evidence(dinosaurs, lufeng, 170.4);
  expect(root?.querySelector('.life-lead a.source-preview')?.getAttribute('href')).toContain(
    'File:Lufengosaurus_huenei_holotype.jpg',
  );
  expect(root?.querySelector('figcaption')?.textContent).toContain('Jonathan Chen, CC BY 4.0');
  expect(root?.querySelector('.life-silhouette')).toBeTruthy();
  expect(root?.textContent).toContain('Tasman Dixon, CC0 1.0');
  expect(root?.textContent).toContain('Asia today');
  expect(root?.textContent).toContain('25 °C');
  expect(root?.querySelector('a.cite')?.getAttribute('href')).toContain('10.5281/zenodo.5718392');
  expect(root?.querySelector('.life-museum')).toBeNull();
});

it('follows the selected site among several finds in a single interval', async () => {
  const site = rex.track.findIndex((p) => p.ma === 70 && p.finds === 19);
  const root = await evidence(dinosaurs, rex, 70, site);
  expect(root?.textContent).toContain('tyrant lizard');
  expect(root?.textContent).toContain('extinct');
  expect(root?.textContent).toContain('49° N, 81° W');
  expect(root?.textContent).toContain('about 21 °C there');
  expect(root?.textContent).not.toContain('53° N, 78° W');
  expect(root?.textContent).toContain('72.5 to 67.5 million years ago');
});

it('keeps the museum catalogue and the GBIF record with each photo, even outside the interval', async () => {
  const root = await evidence(dinosaurs, rex, 150);
  expect(root?.querySelectorAll('.life-museum')).toHaveLength(3);
  expect(root?.textContent).toContain('USNM PAL537768');
  expect(root?.textContent).toContain('Michael Brett-Surman');
  expect(root?.textContent).not.toContain('Climate from');
  expect(root?.querySelector('.life-museum a[href*="gbif.org/occurrence/"]')).toBeTruthy();
  expect(root?.querySelector('.life-museum a[href*="creativecommons.org"]')).toBeTruthy();
  const related = root?.querySelector('.life-collection');
  expect(related?.textContent).toContain('From the same genus');
  const next = related?.querySelector<HTMLButtonElement>('.life-next-view');
  expect(related?.textContent).toContain('SUE');
  next?.click();
  expect(related?.textContent).toContain('Trix');
  expect(related?.textContent).toContain('AbstractionBlue');
  next?.click();
  expect(related?.textContent).toContain('Hay Kranen');
  next?.click();
  expect(related?.textContent).toContain('Stan · cast');
  next?.click();
  expect(related?.querySelector('img')?.alt).toContain('New York');
  expect(related?.textContent).toContain('Eqdoktor');
  next?.click();
  expect(related?.textContent).toContain('Scotty');
  next?.click();
  expect(related?.textContent).toContain('Rio de Janeiro');
  next?.click();
  expect(related?.querySelector('img')?.alt).toContain('Brain cast');
  expect(related?.textContent).toContain('Robert Jones');
  expect(related?.textContent).toContain('© Australian Museum');
});

it('shows the Australian Museum display with the original photo credit and collection search', async () => {
  const root = await evidence(dinosaurs, find(dinosaurs, 'Muttaburrasaurus'), 100);
  const display = root?.querySelector('.life-collection');
  expect(display?.querySelector('img')?.alt).toContain('Canberra');
  display?.querySelector<HTMLButtonElement>('.life-next-view')?.click();
  expect(display?.querySelector('img')?.alt).toContain('Mounted skull');
  expect(display?.textContent).toContain('Matt Martyniuk');
  expect(display?.textContent).toContain('CC BY-SA 4.0');
  expect(root?.querySelector('.life-other')?.textContent).toContain('Muttaburrasaurus');
});

it('does not transfer a site or image on an approximate match', async () => {
  expect(await evidence(dinosaurs, { ...rex, pbdb: 0 }, 70)).toBeNull();
  expect(await evidence(dinosaurs, { ...rex, rank: 'family' }, 70)).toBeNull();
  expect(await evidence(dinosaurs, { ...rex, name: lufeng.name }, 70)).toBeNull();
  const track = lufeng.track.map((p) => ({ ...p, longitude: p.longitude + 0.1 }));
  const moved = await evidence(dinosaurs, { ...lufeng, track }, 170);
  expect(moved?.textContent).not.toContain('Asia today');
  const shifted = await evidence({ ...dinosaurs, stepMa: 10 }, lufeng, 170);
  expect(shifted?.textContent).not.toContain('Asia today');
});

it('can resolve a dinosaur tree taxon filed under birds, and labels borrowed silhouettes', async () => {
  const bird = await evidence(dinosaurs, find(dinosaurs, 'Archaeopteryx'), 150);
  expect(bird?.querySelector('.life-lead figcaption')?.textContent).toContain('H. Raab');
  const cousin = await evidence(dinosaurs, find(dinosaurs, 'Nyasasaurus'), 245);
  expect(cousin?.textContent).toContain('Group silhouette');
  expect(cousin?.querySelector('.life-lead')).toBeNull();
});

it('shows both cited DNA estimates for a family without assigning the family a site', async () => {
  const root = await evidence(mammals, find(mammals, 'Equidae'), 50);
  const dates = root?.querySelector('.life-node-dates');
  expect(dates?.querySelectorAll('h4 a.cite')).toHaveLength(2);
  expect(dates?.textContent).toContain(SOURCES.upham2019.name);
  for (const link of dates?.querySelectorAll('h4 a.cite') ?? [])
    expect(link.getAttribute('href')).toBe(citeHref('upham2019'));
  expect(dates?.textContent).toContain('Split from');
  expect(dates?.textContent).toContain('First branching within the group');
  expect(root?.textContent).not.toContain('Climate from');
  const noDNA = await evidence(mammals, find(mammals, 'Smilodon'), 5);
  expect(noDNA?.querySelector('.life-node-dates')).toBeNull();
});

it('keeps the fossil and molecular disagreement visible for each Myotis study', async () => {
  const view = await load(mammals, find(mammals, 'Myotis'));
  view?.update(30);
  const dates = view?.root.querySelector('.life-node-dates');
  expect(dates?.textContent.match(/the fossils and this dating disagree/g)).toHaveLength(2);
  view?.update(15);
  expect(view?.root.querySelector('.life-node-dates')).toBe(dates);
});

it.each([
  ['Mammalia', 'First branching within the group', 'Split from'],
  ['Ornithorhynchidae', 'Split from Tachyglossidae', 'First branching within the group'],
  ['Metatheria', 'Split from its nearest relatives', 'Split from undefined'],
  ['Myzopodidae', 'Split from the rest of Yangochiroptera', 'Split from Yangochiroptera'],
])(
  'reports only the available molecular events and relatives for %s',
  async (name, present, absent) => {
    const root = await evidence(mammals, find(mammals, name), 60);
    const dates = root?.querySelector('.life-node-dates');
    expect(dates?.textContent).toContain(present);
    expect(dates?.textContent).not.toContain(absent);
  },
);

it('clears the previous temperature when the next site has no climate data', async () => {
  const view = await load(mammals, find(mammals, 'Cimexomys'));
  view?.update(70);
  expect(view?.root.textContent).toContain('Climate from');
  view?.update(65);
  expect(view?.root.textContent).toContain('54° N, 82° W');
  expect(view?.root.textContent).not.toContain('°C');
  expect(view?.root.textContent).not.toContain('Climate from');
});

it('keeps museum photos mounted while scrubbing within the same region', async () => {
  const view = await load(dinosaurs, rex);
  view?.update(70);
  const photo = view?.root.querySelector('.life-museum img');
  expect(photo).toBeTruthy();
  view?.update(80);
  expect(view?.root.querySelector('.life-museum img')).toBe(photo);
  expect(view?.root.textContent).toContain('82.5 to 77.5 million years ago');
});

it('loads on demand, shares pending files and retries only the failed catalogue', async () => {
  let missing = true;
  const request = vi.fn((url: string) => {
    if (missing && url.endsWith('/pictures.json'))
      return Promise.resolve(new Response(null, { status: 404 }));
    return serve(url);
  });
  const show = createLifeEvidence('public/', request);
  expect(request).not.toHaveBeenCalled();
  const [a, b] = await Promise.all([show(dinosaurs, rex), show(dinosaurs, rex)]);
  a?.update(70);
  b?.update(70);
  // The Sydney gallery already supplies the genus preview for Tyrannosaurus.
  expect(request.mock.calls.map(([url]) => url).sort()).toEqual([
    'public/data/life-stories/dinosaurs.json',
    'public/data/life-stories/museums.json',
    'public/data/life-stories/pictures.json',
  ]);
  expect(a).not.toBe(b);
  expect(a?.root.querySelector('.life-museum')).toBeTruthy();
  expect(b?.root.querySelector('.life-lead')).toBeNull();
  missing = false;
  request.mockClear();
  expect((await show(dinosaurs, rex))?.root.querySelector('.life-lead')).toBeTruthy();
  expect(request.mock.calls).toEqual([['public/data/life-stories/pictures.json']]);
});

it('leaves the base record alone if no group catalogue is available', async () => {
  const unavailable = createLifeEvidence('public/', () => Promise.reject(new Error('offline')));
  expect(await unavailable(mammals, find(mammals, 'Equidae'))).toBeNull();
});
