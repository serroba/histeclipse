// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import saved from '../../../../search/vectors.json';
import { passagesFile } from '../../../util/passagesFile';
import { loadPassages, type Anchor } from '../../../text/passages';
import { workspace } from './workspace';
import { launchConnections } from './launcher';

/** The set saved in the repository, as the build serves it once it is up to date. */
const vectorsFile = (url: string): Response =>
  url.endsWith('.json')
    ? new Response(JSON.stringify(saved.index))
    : new Response(new Uint8Array(gunzipSync(readFileSync('search/vectors.bin.gz'))));
const { passages } = await loadPassages('passages', () =>
  Promise.resolve(new Response(JSON.stringify(passagesFile()))),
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
function setup(remember?: (raw: string) => void) {
  const visit = vi.fn<(a: Anchor) => void>(),
    back = vi.fn();
  const app = workspace({ base: '', passages, visit, back, ...(remember ? { remember } : {}) });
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
  expect(read('.cx-status')).toContain('5 stops');
  control('Next step').click();
  expect(read('.cx-reason')).toContain('cites');
  control('Previous step').click();
  control('Mass extinctions').click();
  const side = document.querySelector<HTMLElement>('.cx-side');
  if (!side) throw new Error('missing inspector');
  side.querySelector<HTMLElement>('.cx-more summary')?.click();
  const source = control('See in simulator');
  side.scrollTop = 48;
  source.click();
  expect(visit.mock.calls[0]?.[0].view).toContain('why=extinctions');
  side.scrollTop = 0;
  app.resume();
  expect(read('.cx-side h2')).toBe('Mass extinctions');
  expect(side.querySelector<HTMLDetailsElement>('.cx-more')?.open).toBe(true);
  expect(side.scrollTop).toBe(48);
  expect(document.activeElement).toBe(source);
  control('Explore here').click();
  control('Previous selection').click();
  expect(read('.cx-status')).toContain('5 stops');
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
  expect(read('.cx-status')).toContain('3 stops');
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
  const fetcher = vi.fn((url: string) => Promise.resolve(vectorsFile(url)));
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

it('selects a one-step path by label, including from the keyboard, and can cancel targeting', () => {
  const { canvas, pen } = setup();
  const input = query('dinosaurs', false);
  input.focus();
  const key = (name: string) =>
    input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
  key('x');
  key('Escape');
  key('ArrowUp');
  expect(document.activeElement).toBe(document.querySelector('.cx-options button:last-child'));
  canvas.focus();
  expect(document.querySelector<HTMLElement>('.cx-options')?.hidden).toBe(true);
  query('Impact craters');
  control('Find path').click();
  control('Cancel path').click();
  control('Find path').click();
  const row = document.querySelector<HTMLButtonElement>('.cx-list button');
  const name = row?.getAttribute('aria-label');
  const pos = pen.fillText.mock.calls.find(([title]) => title === name);
  if (!pos) throw new Error('Missing first paper caption');
  const point = {
    clientX: Number(pos[1]),
    clientY: Number(pos[2]),
    pointerId: 1,
  };
  canvas.dispatchEvent(new PointerEvent('pointerdown', point));
  canvas.dispatchEvent(new PointerEvent('pointerup', point));
  expect(read('.cx-status')).toContain('2 stops ·');
  control('Next step').click();
  expect(read('.cx-side h2')).toBe(name);
  control('Explore here').click();
  control('People').click();
  document.querySelector<HTMLButtonElement>('.cx-list button')?.click();
  expect(read('.cx-meta')).toContain('Author credit');
});

it('rotates by drag, zooms by wheel, ignores background taps and finishes a flight', () => {
  const { canvas, pen, app } = setup();
  const send = (type: string, x: number) =>
    canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: 12, pointerId: 2 }));
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
  send('pointerdown', 15);
  send('pointermove', 120);
  send('pointerup', 120);
  canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 80 }));
  send('pointerdown', 0);
  send('pointerup', 0);
  expect(read('.cx-side h2')).toBe('Impact craters');
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.useFakeTimers();
  app.open('The dinosaurs');
  vi.advanceTimersByTime(600);
  expect(read('.cx-side h2')).toBe('The dinosaurs');
  const calls = pen.clearRect.mock.calls.length;
  control('Time').click();
  vi.advanceTimersByTime(600);
  expect(pen.clearRect.mock.calls.length).toBeGreaterThan(calls + 1);
});

it('opens a secondary mission location and identifies the supporting source', () => {
  const { app, visit } = setup();
  app.open('', 'mission:d00007');
  const other = document.querySelector<HTMLButtonElement>('.cx-actions details button');
  expect(other).toBeTruthy();
  other?.click();
  expect(visit).toHaveBeenCalledWith(passages.find((p) => p.id === 'mission:d00007')?.anchors[1]);
  app.resume();
  app.open('', 'source:gplates');
  expect(read('.cx-actions')).toContain('Open source');
  app.open('', 'planet:11 Com b');
  control('Time').click();
  expect(read('.cx-status')).toContain('No nearby matches');
  control('Universe').click();
  document.querySelector<HTMLButtonElement>('.cx-list button')?.click();
  expect(read('.cx-actions')).toContain('Read publication');
});

it('keeps search available when the graph fails to load, then retries on demand', async () => {
  const dialog = document.createElement('dialog');
  const status = document.createElement('span');
  document.body.append(dialog);
  dialog.showModal();
  let fail = true;
  const launch = launchConnections(
    dialog,
    '',
    vi.fn(),
    vi.fn(),
    () => {
      if (fail) throw new Error('cannot read passages');
      return passages;
    },
    () => '',
    status,
  );
  launch.enter();
  launch.enter();
  await vi.waitFor(() => {
    expect(status.textContent).toContain('Could not open');
  });
  fail = false;
  launch.enter();
  dialog.close();
  await vi.waitFor(() => {
    expect(document.querySelector('.cx')).toBeTruthy();
  });
  expect(document.querySelector('.cx[open]')).toBeNull();
  dialog.showModal();
  launch.enter();
  expect(read('.cx-side h2')).toBe('Mass extinctions');
});

it('handles a reduced catalogue, a disconnected view and searches without results', () => {
  const subset = passages.filter((p) => p.kind === 'mission').slice(0, 1);
  const app = workspace({
    base: '',
    passages: subset,
    back: vi.fn(),
    visit: vi.fn(),
  });
  app.open('no_such_mission123456');
  expect(read('.cx-options')).toContain('No matches');
  control('Surprise me').click();
  expect(read('.cx-status')).toContain('No multi-step');
  app.open('', 'mission:d00002');
  control('Find path').click();
  expect(document.querySelector<HTMLInputElement>('.cx-studies input')?.checked).toBe(true);
});

it('lets readers browse with the keyboard even if drawing is unavailable', () => {
  const app = workspace({ base: '', passages, back: vi.fn(), visit: vi.fn() });
  const canvas = document.querySelector('canvas');
  if (!canvas) throw new Error('no canvas');
  Object.defineProperties(canvas, {
    clientWidth: { value: 840 },
    clientHeight: { value: 580 },
    getContext: { value: () => null },
  });
  app.open('dinosaurs');
  app.resume();
  control('Find path').click();
  query('Impact craters');
  expect(read('.cx-status')).toContain('5 stops');
});

it('loads similarities in the background and reports absent vectors on return', async () => {
  const sample = passages.filter((p) => p.id === 'why:impacts');
  const app = workspace({ base: '', passages: sample, back: vi.fn(), visit: vi.fn() });
  const fetcher = vi.fn((url: string) => Promise.resolve(vectorsFile(url)));
  vi.stubGlobal('fetch', fetcher);
  app.open('');
  control('Similar text').click();
  control('Close connections').click();
  await vi.waitFor(() => {
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  app.resume();
  await vi.waitFor(() => {
    expect(read('.cx-status')).toContain('No similar texts');
  });
});

it('animates the guided path separately from a neighbourhood flight', () => {
  const { pen } = setup();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.useFakeTimers();
  control('Find path').click();
  query('dinosaurs');
  vi.advanceTimersByTime(600);
  const calls = pen.clearRect.mock.calls.length;
  control('Next step').click();
  vi.advanceTimersByTime(600);
  expect(pen.clearRect.mock.calls.length).toBeGreaterThan(calls + 1);
  expect(read('.cx-reason')).toContain('cites');
});

it('keeps focus while stepping and pauses for a citation or tools', () => {
  setup();
  vi.useFakeTimers();
  control('Find path').click();
  query('dinosaurs');
  const next = control('Next step');
  next.focus();
  next.click();
  expect(document.activeElement).toBe(next);
  control('Play journey').click();
  document.querySelector<HTMLElement>('.cx-more summary')?.click();
  vi.advanceTimersByTime(4000);
  expect(read('.cx-bar')).toContain('2 / 5');
  control('Expand details').click();
  control('Path tools').click();
  expect(control('Expand details').getAttribute('aria-expanded')).toBe('false');
  control('Expand details').click();
  expect(control('Path tools').getAttribute('aria-expanded')).toBe('false');
});

it('rebuilds a paused reading from graph IDs after the page goes away', () => {
  let saved = '';
  const { canvas } = setup((raw) => {
    saved = raw;
  });
  control('Find path').click();
  query('dinosaurs');
  control('Next step').click();
  control('Next step').click();
  control('Expand details').click();
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: '+' }));
  const side = document.querySelector<HTMLElement>('.cx-side');
  if (!side) throw new Error('Missing inspector');
  side.querySelector<HTMLElement>('.cx-more summary')?.click();
  control('See in simulator').focus();
  side.scrollTop = 67;
  window.dispatchEvent(new Event('pagehide'));
  expect(saved).not.toContain('Mass extinctions');
  expect(saved).toContain('"zoom":1.2');
  document.body.replaceChildren();
  const { app } = setup();
  control('Close connections').click();
  expect(app.resume('broken')).toBe(false);
  expect(app.resume(saved.replace('why:extinctions', 'why:missing'))).toBe(false);
  expect(app.resume(saved)).toBe(true);
  expect(read('.cx-side h2')).toBe('Mass extinctions');
  expect(read('.cx-bar')).toContain('3 / 5');
  expect(control('Play journey').disabled).toBe(false);
  expect(control('Collapse details').getAttribute('aria-expanded')).toBe('true');
  expect(document.querySelector('.cx-more[open]')).not.toBeNull();
  expect(document.querySelector('.cx-side')?.scrollTop).toBe(67);
  expect(document.activeElement).toBe(control('See in simulator'));
  control('Explore here').click();
  control('Previous selection').click();
  expect(document.querySelector('.cx-more[open]')).not.toBeNull();
  expect(document.querySelector('.cx-side')?.scrollTop).toBe(67);
});
