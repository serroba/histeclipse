// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import nearby from '../../../public/data/nearby-stars.json';
import named from '../../../public/data/star-names.json';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { FeatureContext } from '../feature';
import { showStar } from './starCard';
import { starFile } from './starFile';

const file = starFile({
  base: '/',
  fetchJson: (url) =>
    Promise.resolve(new Response(JSON.stringify(url.endsWith('star-names.json') ? named : nearby))),
});

async function pick(hip: number) {
  const show = vi.fn<(card: MarkerCardContent) => void>();
  const change = vi.fn();
  await showStar({ cards: { show }, change } as unknown as FeatureContext<'cards'>, file, hip);
  const card = show.mock.calls[0]?.[0];
  const table = card?.guide?.[0];
  return { card, table, change };
}

it('compares both Alpha Centauri stars with the Sun on one scale and identifies the model', async () => {
  const { card, table } = await pick(71683);
  expect(card?.title).toBe('Alpha Centauri');
  expect(table?.textContent).toContain('Model mass');
  expect(table?.textContent).toContain('Rigil Kentaurus');
  expect(table?.textContent).toContain('Toliman');
  const widths = Array.from(table?.querySelectorAll('i') ?? [], (i) => parseFloat(i.style.width));
  expect(widths[1]).toBe(100);
  expect(widths[0]).toBeGreaterThan(widths[2] ?? 100);
  expect(card?.note).toContain('main-sequence');
  expect((await pick(71681)).card).toBeUndefined();
  expect((await pick(-1)).card).toBeUndefined();
});

it('uses the planet catalogue when the HIP number, row and distance agree', async () => {
  const { card, table, change } = await pick(21421);
  expect(card?.title).toBe('Aldebaran');
  expect(table?.textContent).toContain('1.13');
  expect(table?.textContent).toContain('45.1');
  expect(table?.textContent).not.toContain('Model');
  expect(card?.links[0]?.label).toContain('NASA');
  card?.action?.run();
  expect(change).toHaveBeenCalledOnce();
});

it('leaves an absent radius out of the comparison and a giant’s mass unknown', async () => {
  const { card, table } = await pick(16537);
  expect(table).toBeUndefined();
  expect(card?.facts).toContainEqual(['Diameter', 'Not listed']);
  expect(card?.facts).toContainEqual(['Mass', '0.82 solar masses']);
  const giant = await pick(69673);
  expect(giant.table?.textContent).toContain('Not listed');
  expect(giant.table?.textContent).not.toContain('Model mass');
});
