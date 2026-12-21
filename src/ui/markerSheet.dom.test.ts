// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createMarkerCard } from './markerCard';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.replaceChildren();
});

const find = { title: 'Seed plants', fossilAge: '150–145 Ma', facts: [], links: [] };

function phone() {
  const media = window.matchMedia('(max-width:760px)');
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  const matches = vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  const card = createMarkerCard();
  document.body.append(card.dialog);
  function resize(mobile: boolean) {
    matches.mockReturnValue(mobile);
    media.dispatchEvent(new Event('change'));
  }
  return { ...card, resize };
}

it('returns to the chosen reading height and keeps panel preferences independent', () => {
  localStorage.setItem('histeclipse.mobile.panels', 'map');
  const { show, dialog, resize } = phone();
  show(find);
  const grip = dialog.querySelector<HTMLButtonElement>('.sheet-toggle');
  const expand = dialog.querySelector<HTMLButtonElement>('.fossil-actions button');
  expect(dialog.dataset['position']).toBe('half');
  expand?.click();
  expect(dialog.dataset['position']).toBe('full');
  grip?.click();
  expect(dialog.dataset['position']).toBe('map');
  show({ ...find, note: 'New image' });
  expect(dialog.dataset['position']).toBe('map');
  grip?.click();
  expect(dialog.dataset['position']).toBe('full');
  expect(expand?.textContent).toBe('Collapse');
  expect(localStorage.getItem('histeclipse.mobile.panels')).toBe('map');
  resize(false);
  expect(dialog.querySelector('.famous-header .famous-close')).not.toBeNull();
  expect(dialog.dataset['position']).toBeUndefined();
  resize(true);
  expect(dialog.dataset['position']).toBe('full');
  expand?.click();
  expect(dialog.dataset['position']).toBe('half');
  show({ title: 'Impact', facts: [], links: [] });
  dialog.querySelector<HTMLButtonElement>('.sheet-size')?.click();
  expect(dialog.dataset['position']).toBe('full');
  dialog.close();
  show(find);
  expect(dialog.dataset['position']).toBe('half');
});

it('keeps the explorer usable and returns the card when the explorer closes', async () => {
  const { show, dialog } = phone();
  const explorer = document.createElement('dialog');
  explorer.className = 'atlas-sheet';
  document.body.append(explorer);
  explorer.showModal();
  show(find);
  expect(dialog.parentElement).toBe(explorer);
  explorer.close();
  await vi.waitFor(() => {
    expect(dialog.open).toBe(false);
  });
  await vi.waitFor(() => {
    expect(dialog.parentElement).toBe(document.body);
  });
});

it('keeps other modal contexts on top', () => {
  const { show, dialog } = phone();
  const other = document.createElement('dialog');
  document.body.append(other);
  other.showModal();
  const modal = vi.spyOn(dialog, 'showModal');
  show(find);
  expect(modal).toHaveBeenCalledOnce();
});
