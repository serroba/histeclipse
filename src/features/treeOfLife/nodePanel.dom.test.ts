// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages } from '../../data/lineages';
import type { MarkerCardContent } from '../../ui/markerCard';
import { element } from '../../ui/dom';
import type { FossilDetails } from '../part';
import { ladderLabel } from '../../ui/timeLadder';
import { nodePanel, type EvidenceSources } from './nodePanel';

const lineages = parseLineages(dinosaurs);
const index = (name: string) => lineages.nodes.findIndex((node) => node.name === name);
const genus = index('Lufengosaurus');
const family = index('Massospondylidae');
const now = { lineages, picked: genus, at: 170.3 };
const photos = readFileSync('public/data/fossil-pictures.json', 'utf8');
const get = () => Promise.resolve(new Response(photos));
function setup(fetchJson: EvidenceSources['fetchJson'] = get) {
  const select = vi.fn();
  const show = vi.fn<(content: MarkerCardContent) => void>();
  const life = vi
    .fn<NonNullable<EvidenceSources['fossilEvidence']>['life']>()
    .mockResolvedValue(null);
  const panel = nodePanel(
    { base: '/', fetchJson, fossilEvidence: { show, life } },
    () => now,
    select,
  );
  document.body.append(panel.open, panel.root);
  return { ...panel, select, show, life };
}

afterEach(() => {
  document.body.replaceChildren();
});

it('shows the exact track and date bin, and keeps the record under the standard dating cards', () => {
  const panel = setup();
  expect(panel.root.hidden).toBe(true);
  expect(panel.life).not.toHaveBeenCalled();
  panel.pick(genus, 195);
  expect(panel.select).toHaveBeenCalledWith(genus, 195);
  expect(panel.root.textContent).toContain('21 finds · 1 site');
  expect(panel.root.textContent).toContain('33.10°, 107.40°');
  expect(panel.root.textContent).toContain('201.4 Ma');
  expect(panel.root.textContent).toContain(lineages.credit);
  expect(panel.root.querySelector('footer a')?.getAttribute('href')).toContain('taxon_no=38641');
  panel.root.querySelector<HTMLButtonElement>('.node-dating')?.click();
  const method = panel.show.mock.calls[0]?.[0];
  expect(method?.title).toBe('How was this dated? Fossils in their layers');
  expect(method?.links[0]?.href).toBe(lineages.source);
  expect(method?.related?.some((a) => a.label.includes('time ladder'))).toBe(true);
  method?.related?.at(-1)?.run();
  expect(panel.show).toHaveBeenCalledTimes(1);
  expect(panel.root.hidden).toBe(false);
});

it('leaves the panel stable within a bin, shows gaps honestly and closes on a different group', () => {
  const p = setup();
  p.open.click();
  expect(p.root.textContent).toContain('1 find · 1 site');
  expect(p.open.getAttribute('aria-expanded')).toBe('true');
  const info = p.root.querySelector('.node-interval');
  p.sync({ ...now, at: 171 });
  expect(p.root.querySelector('.node-interval')).toBe(info);
  p.sync({ ...now, at: 180 });
  expect(p.root.textContent).toContain('No mapped finds');
  expect(p.root.querySelector('.node-sites')).toBeNull();
  p.sync({ ...now, lineages: { ...lineages } });
  expect(p.root.hidden).toBe(true);
  expect(document.activeElement).toBe(p.open);
  expect(p.dismiss()).toBe(false);
});

it('identifies an internal node without assigning it a descendant’s site or age', () => {
  const p = setup();
  p.pick(family);
  expect(p.root.querySelector('h3')?.textContent).toBe('Massospondylidae');
  expect(p.root.textContent).toContain('oldest recorded member');
  expect(p.root.textContent).toContain('Genera6');
  expect(p.root.querySelector('.node-sites')).toBeNull();
  expect(p.root.querySelector('footer a')?.getAttribute('href')).toContain('taxon_no=56621');
  p.open.click();
  expect(p.root.hidden).toBe(true);
  p.sync(now);
  expect(p.root.hidden).toBe(true);
});

it('opens the root without an enrichment provider and never labels a rounded zero age as living', () => {
  const recent = parseLineages(
    JSON.parse(readFileSync('public/data/time-tree/mammals.json', 'utf8')),
  );
  const panel = nodePanel(
    { base: '/', fetchJson: get },
    () => ({ lineages: recent, picked: -1, at: 0 }),
    vi.fn(),
  );
  panel.open.click();
  expect(panel.root.querySelector('h3')?.textContent).toBe('Mammalia');
  expect(panel.root.querySelector('.node-ancestry')).toBeNull();
  expect(panel.root.querySelector('.node-dating')).toBeNull();
  expect(panel.root.textContent).toContain('0 Ma interval');
  expect(panel.root.textContent).not.toContain('Today');
});

it('keeps the photograph in place when a site or interval changes', async () => {
  const p = setup();
  const picked = index('Tyrannosaurus');
  const selection = { lineages, picked, at: 70, site: 2 };
  const update = vi.fn();
  const photo = element('figure', { class: 'life-lead' });
  p.life.mockResolvedValueOnce({ root: element('div', {}, photo), update });
  p.pick(picked, 70);
  p.sync(selection);
  await vi.waitFor(() => {
    expect(update).toHaveBeenLastCalledWith(70, 2);
  });
  p.sync({ ...selection, site: 3 });
  expect(update).toHaveBeenLastCalledWith(70, 3);
  p.sync({ ...selection, at: 75 });
  expect(p.root.querySelector('.node-art .life-lead')).toBe(photo);
  expect(p.life).toHaveBeenCalledTimes(1);
});

it('marks the precise slider time on the dating ladder, even within one interval', () => {
  const p = setup();
  p.open.click();
  p.sync({ ...now, at: 171 });
  p.root.querySelector<HTMLButtonElement>('.node-dating')?.click();
  p.show.mock.calls[0]?.[0].related?.find((item) => item.label.includes('time ladder'))?.run();
  expect(p.show.mock.calls[1]?.[0].model?.label).toBe(ladderLabel(171e6));
});

it('shares the globe’s photo, licence and source on a taxon without Life media', async () => {
  const fetchJson = vi.fn(get);
  const p = setup(fetchJson);
  p.pick(index('Allosaurus'));
  await vi.waitFor(() => {
    expect(p.root.querySelector('img')?.alt).toBe('Allosaurus');
  });
  expect(p.root.querySelector('figcaption')?.textContent).toContain('via Wikimedia Commons');
  expect(p.root.querySelector('.node-art .source-direct')?.getAttribute('href')).toContain(
    'commons.wikimedia.org',
  );
  p.pick(genus);
  expect(fetchJson).toHaveBeenCalledTimes(1);
  expect(p.root.querySelector('img')).toBeNull();
});

it('keeps a delayed image from an earlier selection out of a different node', async () => {
  const p = setup();
  let finish!: (record: FossilDetails) => void;
  const late = new Promise<FossilDetails>((resolve) => {
    finish = resolve;
  });
  p.life
    .mockReturnValueOnce(late)
    .mockResolvedValueOnce({ root: element('div', {}, 'New credit'), update: vi.fn() });
  p.pick(genus, 170);
  p.pick(family);
  await vi.waitFor(() => {
    expect(p.root.textContent).toContain('New credit');
  });
  finish({ root: element('div', {}, 'Old credit'), update: vi.fn() });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(p.root.textContent).not.toContain('Old credit');
  expect(p.root.textContent).toContain('New credit');
});

it('uses the fossil record even when both picture files are offline and retries later', async () => {
  const fetchJson = vi.fn(get).mockRejectedValueOnce(new Error('offline'));
  const p = setup(fetchJson);
  p.life.mockRejectedValue(new Error('offline'));
  p.pick(genus);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(p.root.textContent).toContain('Lufengosaurus');
  expect(p.root.querySelector('.node-dating')).not.toBeNull();
  p.dismiss();
  p.pick(index('Allosaurus'));
  await vi.waitFor(() => {
    expect(p.root.querySelector('img')?.alt).toBe('Allosaurus');
  });
  expect(fetchJson).toHaveBeenCalledTimes(2);
});
