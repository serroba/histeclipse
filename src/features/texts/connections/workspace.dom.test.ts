// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import data from '../../../../public/data/passages.json';
import { loadPassages, type Anchor } from '../../../text/passages';
import { workspace } from './workspace';
import { launchConnections } from './launcher';

const { passages } = await loadPassages('passages', () =>
  Promise.resolve(new Response(JSON.stringify(data))),
);
afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function control(name: string) {
  const b = Array.from(document.querySelectorAll<HTMLButtonElement>('.cx button')).find(
    (b) => b.getAttribute('aria-label') === name || b.textContent === name,
  );
  if (!b) throw new Error('Missing ' + name);
  return b;
}
function query(text: string, accept = true) {
  const input = document.querySelector<HTMLInputElement>('.cx-finder input');
  if (!input) throw new Error('missing finder');
  input.value = text;
  input.dispatchEvent(new Event('input'));
  if (accept) input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  return input;
}
const read = (selector: string) => document.querySelector(selector)?.textContent;
function setup() {
  const visit = vi.fn<(a: Anchor) => void>(),
    back = vi.fn();
  const app = workspace({ base: '', passages, visit, back });
  const canvas = document.querySelector('canvas');
  if (!canvas) throw new Error('missing canvas');
  const grad = () => ({ addColorStop: vi.fn() });
  const pen = {
    createRadialGradient: grad,
    createLinearGradient: grad,
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    setTransform: vi.fn(),
    moveTo: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    quadraticCurveTo: vi.fn(),
    setLineDash: vi.fn(),
    roundRect: vi.fn(),
    fillText: vi.fn(),
    measureText: (text: string) => ({ width: text.length * 7 }),
  };
  Object.defineProperties(canvas, {
    clientWidth: { value: 840 },
    clientHeight: { value: 580 },
    getContext: { value: () => pen },
    setPointerCapture: { value: vi.fn() },
  });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  app.open('Impact craters');
  return { visit, back, app, pen, canvas };
}

it('orbits and zooms, shows the relation, and opens and restores a study journey', () => {
  const { app, canvas, visit, pen } = setup();
  expect(pen.fillText).toHaveBeenCalled();
  for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', '+', '-', 'Home'])
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key }));
  control('Zoom in').click();
  control('Zoom out').click();
  control('Reset camera').click();
  canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: 420, clientY: 279 }));
  expect(read('.cx-hint')).toBe('Impact craters');
  canvas.dispatchEvent(new PointerEvent('pointerleave'));
  control('Find path').click();
  query('Impact craters');
  expect(read('.cx-status')).toContain('different');
  query('11 Com b');
  expect(read('.cx-status')).toContain('No study path');
  query('dinosaurs');
  expect(read('.cx-status')).toContain('4 steps');
  control('Next step').click();
  expect(read('.cx-reason')).toContain('cites');
  control('Previous step').click();
  control('Mass extinctions').click();
  control('See in simulator').click();
  expect(visit.mock.calls[0]?.[0].view).toContain('why=extinctions');
  app.resume();
  expect(read('.cx-side h2')).toBe('Mass extinctions');
  control('Explore here').click();
  control('Previous selection').click();
  expect(read('.cx-status')).toContain('4 steps');
});
it('explores alternate projections, pagination, and steps between sources', () => {
  const { app, back } = setup();
  control('Next group').click();
  expect(read('.cx-pages')).toContain('9–');
  control('Previous group').click();
  for (const view of ['Evidence', 'People', 'Time', 'Universe']) {
    control(view).click();
    expect(control(view).getAttribute('aria-pressed')).toBe('true');
  }
  const row = document.querySelector<HTMLButtonElement>('.cx-list button');
  row?.dispatchEvent(new Event('pointerenter'));
  expect(read('.cx-hint')).toContain('cites');
  row?.dispatchEvent(new Event('pointerleave'));
  row?.click();
  expect(read('.cx-meta')).toContain('Paper');
  control('Previous selection').click();
  control('Find path').click();
  document.querySelector<HTMLInputElement>('.cx-studies input')?.click();
  query('11 Com b');
  expect(read('.cx-status')).toContain('No documented');
  query('dinosaurs');
  expect(read('.cx-status')).toContain('2 steps');
  control('Back to search').click();
  expect(back).toHaveBeenCalledOnce();
  app.open('', 'why:extinctions');
  control('Show more').click();
  expect(document.querySelectorAll('.cx-row').length).toBeGreaterThan(30);
  control('Close connections').click();
});
it('plays, pauses and restarts an unexpected journey', () => {
  const { app } = setup();
  vi.useFakeTimers();
  control('Surprise me').click();
  control('Play journey').click();
  vi.advanceTimersByTime(3000);
  expect(read('.cx-bar')).toContain('2 /');
  control('Pause').click();
  vi.advanceTimersByTime(5000);
  expect(read('.cx-bar')).toContain('2 /');
  control('Play journey').click();
  vi.advanceTimersByTime(30000);
  expect(control('Next step').disabled).toBe(true);
  control('Play journey').click();
  expect(read('.cx-bar')).toContain('1 /');
  control('Pause').click();
  app.open('dinosaurs');
  const input = query('zzznonexistent', false);
  expect(read('.cx-options')).toContain('No matches');
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(document.querySelector<HTMLElement>('.cx-options')?.hidden).toBe(true);
  query('Impact craters', false);
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  expect(document.activeElement?.textContent).toContain('Impact craters');
});
it('recovers from missing embeddings and never requests the query model', async () => {
  setup();
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
  control('Similar text').click();
  await vi.waitFor(() => {
    expect(read('.cx-status')).toContain('Could not load');
  });
  const fetcher = vi.fn((url: string) =>
    Promise.resolve(new Response(new Uint8Array(readFileSync('public/' + url)))),
  );
  vi.stubGlobal('fetch', fetcher);
  control('Similar text').click();
  await vi.waitFor(() => {
    expect(read('.cx-status')).toContain('Dotted');
  });
  control('Similar text').click();
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
    'data/passage-vectors.json',
    'data/passage-vectors.bin',
  ]);
});
it('opens on demand and restores the previous selection after a visit', async () => {
  const dialog = document.createElement('dialog');
  document.body.append(dialog);
  dialog.showModal();
  const visit = vi.fn();
  const launch = launchConnections(
    dialog,
    '',
    vi.fn(),
    visit,
    () => passages,
    () => 'dinosaurs',
    document.createElement('span'),
  );
  expect(document.querySelector('.cx')).toBeNull();
  launch.button.click();
  await vi.waitFor(() => {
    expect(read('.cx h2')).toBe('The dinosaurs');
  });
  control('See in simulator').click();
  expect(visit).toHaveBeenCalled();
  dialog.showModal();
  launch.resume.click();
  expect(read('.cx h2')).toBe('The dinosaurs');
  control('Close connections').click();
  dialog.showModal();
  launch.enter('source:abbott2016');
  expect(read('.cx h2')).toContain('Abbott');
});
