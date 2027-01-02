// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadApolloPhoto } from '../../data/apolloPhotos';
import { backStep } from '../../ui/backStep';
import { openApolloPhoto } from './apolloViewer';

vi.mock('../../data/apolloPhotos', () => ({ loadApolloPhoto: vi.fn() }));
vi.mock('../../ui/backStep', () => ({ backStep: vi.fn() }));

const undo = vi.fn();
const photo = {
  frame: 'M175428601R',
  date: '2011-11-08',
  metresPerPixel: 0.5,
  width: 1000,
  height: 562,
  image: new Blob(),
  credit: 'NASA/GSFC/Intuitive Machines',
  layers: ['Hardware', 'EVA 1', 'EVA 2'].map((label) => ({
    label,
    load: vi.fn(() => Promise.resolve(new Blob())),
  })),
};
const create = vi.fn();
const revoke = vi.fn();
const opener = document.createElement('button');
beforeEach(() => {
  document.body.append(opener);
  opener.focus();
  vi.mocked(backStep).mockReturnValue(undo);
  vi.mocked(loadApolloPhoto).mockResolvedValue(photo);
  vi.spyOn(HTMLImageElement.prototype, 'decode').mockResolvedValue();
  create.mockImplementation(() => 'blob:test-' + String(create.mock.calls.length));
  vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
});
afterEach(() => {
  document.querySelector('dialog')?.close();
  opener.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function open(id = 'apollo-12') {
  openApolloPhoto(id, vi.fn());
  const dialog = document.querySelector('dialog');
  if (dialog?.open !== true) throw new Error('Missing dialog');
  return dialog;
}
function press(name: string) {
  const button = [...document.querySelectorAll<HTMLButtonElement>('dialog button')].find(
    (b) => b.textContent === name,
  );
  if (!button) throw new Error(name);
  button.click();
  return button;
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

it('opens unannotated, zooms in place and keeps each layer independent until close', async () => {
  const dialog = open();
  await settled();
  expect(dialog.querySelector('img')?.alt).toContain('crater at lower right');
  expect(dialog.textContent).toContain(
    'M175428601R · 8 November 2011 · 0.5 m per original pixel · NASA/GSFC/Intuitive Machines',
  );
  expect(dialog.textContent).toContain('Individual bootprints');
  expect(dialog.querySelectorAll('[aria-pressed=false]')).toHaveLength(3);
  expect(dialog.querySelectorAll('img')).toHaveLength(1);
  for (const layer of photo.layers) expect(layer.load).not.toHaveBeenCalled();
  press('Full size');
  press('Hardware labels');
  press('Moonwalk 2');
  await settled();
  expect(dialog.querySelector('[data-full]')?.querySelectorAll('img')).toHaveLength(3);
  press('Hardware labels');
  expect(dialog.querySelectorAll('img:not([hidden])')).toHaveLength(2);
  expect(dialog.querySelector('[aria-pressed=true]')?.textContent).toBe('Moonwalk 2');
  press('Hardware labels');
  expect(photo.layers[0]?.load).toHaveBeenCalledOnce();
  press('Fit image');
  expect(dialog.querySelector('[data-full]')).toBeNull();
  press('×');
  expect(dialog.isConnected).toBe(false);
  expect(undo).toHaveBeenCalledOnce();
  expect(revoke.mock.calls.flat()).toEqual(['blob:test-1', 'blob:test-2', 'blob:test-3']);
});

it('retries a failed decode, then retries only the unavailable annotation', async () => {
  vi.spyOn(HTMLImageElement.prototype, 'decode').mockRejectedValueOnce(new Error('WebP'));
  const dialog = open();
  await settled();
  expect(dialog.querySelector('[role=alert]')?.textContent).toContain('source link');
  expect(revoke).toHaveBeenCalledWith('blob:test-1');
  press('Retry');
  await settled();
  const image = dialog.querySelector('img');
  photo.layers[1]?.load.mockRejectedValueOnce(new Error('offline'));
  const control = press('Moonwalk 1');
  await settled();
  expect(control.getAttribute('aria-pressed')).toBe('false');
  expect(dialog.textContent).toContain('Moonwalk 1 unavailable');
  press('Moonwalk 1');
  await settled();
  expect(dialog.querySelector('img')).toBe(image);
  expect(dialog.querySelectorAll('img')).toHaveLength(2);
  expect(loadApolloPhoto).toHaveBeenCalledTimes(2);
});

it('honours a toggle off during loading and ignores requests that finish after Back', async () => {
  const dialog = open();
  await settled();
  press('Moonwalk 2');
  press('Moonwalk 2');
  await settled();
  expect(dialog.querySelectorAll('img:not([hidden])')).toHaveLength(1);
  press('Moonwalk 1');
  vi.mocked(backStep).mock.calls[0]?.[0]();
  expect(dialog.isConnected).toBe(false);
  expect(document.activeElement).toBe(opener);
  await settled();
  expect(create).toHaveBeenCalledTimes(2);
  expect(revoke).toHaveBeenCalledTimes(2);
});

it('never shows orbital scale or annotations on the crew’s surface photo', async () => {
  const first = open();
  first.close();
  vi.mocked(loadApolloPhoto).mockResolvedValueOnce({
    ...photo,
    frame: 'AS12-48-7134',
    metresPerPixel: null,
    layers: [],
  });
  const next = open('surveyor');
  await settled();
  expect(next.querySelector('img')?.alt).toContain('Pete Conrad');
  expect(next.textContent).toContain('AS12-48-7134');
  expect(next.textContent).not.toContain('pixel');
  expect(next.querySelector('[aria-pressed]')).toBeNull();
  expect(create).toHaveBeenCalledOnce();
});
