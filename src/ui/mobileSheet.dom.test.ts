// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { element } from './dom';
import { dragSheet, mobileSheet, snap } from './mobileSheet';
import { scienceBar } from './scienceSheet';
import { joinGlobePanels, sayOnStrip } from './globePanels';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.replaceChildren();
});

function phone() {
  const media = window.matchMedia('(max-width:760px)');
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  const matches = vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  return (mobile: boolean) => {
    matches.mockReturnValue(mobile);
    media.dispatchEvent(new Event('change'));
  };
}

function mount(clock = true) {
  const body = element('div', { id: 'test-content' });
  const root = element('nav', {}, body);
  document.body.append(root);
  const sheet = mobileSheet({ root, body, clock, initial: 'map' });
  const grip = root.querySelector('button');
  const size = root.querySelector<HTMLButtonElement>('.sheet-size');
  if (!grip || !size) throw new Error('missing controls');
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 340, 108));
  grip.setPointerCapture = vi.fn();
  function send(type: string, y: number, t: number, id = 1) {
    const event = new PointerEvent(type, { clientY: y, isPrimary: true, pointerId: id });
    Object.defineProperty(event, 'timeStamp', { value: t });
    grip?.dispatchEvent(event);
  }
  return { root, grip, size, sheet, send };
}

it('picks the nearest height or follows the flick, bounded by the two ends', () => {
  const h = { map: 100, half: 400, full: 700 };
  expect(snap('map', h, 271, 0)).toBe('half');
  expect(snap('half', h, 370, 0.7)).toBe('map');
  expect(snap('full', h, 700, -1)).toBe('full');
  expect(snap('map', h, 700, -1)).toBe('full');
  expect(snap('full', h, 100, 1)).toBe('map');
});

it('remembers the last reading size even when reloaded on the map', () => {
  const { root, grip, size, sheet } = mount();
  sheet.offerChart();
  expect(root.dataset['position']).toBe('half');
  size.click();
  expect(root.dataset['position']).toBe('full');
  size.click();
  expect(root.dataset['position']).toBe('half');
  grip.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
  grip.click();
  sheet.offerChart();
  expect(root.dataset['position']).toBe('map');
  sheet.dispose();
  expect(root.dataset['position']).toBeUndefined();
  const next = mount();
  next.grip.click();
  expect(next.root.dataset['position']).toBe('full');
  for (const key of ['ArrowDown', 'Tab'])
    next.grip.dispatchEvent(new KeyboardEvent('keydown', { key }));
  expect(next.root.dataset['position']).toBe('half');
});

it('works in memory with browser storage blocked', () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new Error('blocked');
  });
  const { grip, root } = mount(false);
  grip.click();
  expect(root.dataset['position']).toBe('half');
});

it('tracks one finger, ignores wobble and a drag click, and handles lost capture', () => {
  const { send, root, grip } = mount();
  grip.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: false }));
  send('pointerdown', 400, 0);
  send('pointermove', 395, 20);
  send('pointermove', 300, 25, 2);
  send('pointerup', 300, 30, 2);
  expect(root.style.height).toBe('');
  send('pointermove', 340, 40);
  expect(root.style.height).toBe('168px');
  send('lostpointercapture', 340, 45);
  expect(root.style.height).toBe('');
  send('pointerdown', 400, 60);
  send('pointermove', 330, 90);
  send('pointerup', 330, 100);
  send('lostpointercapture', 330, 101);
  grip.dispatchEvent(new MouseEvent('click', { detail: 1 }));
  expect(root.dataset['position']).toBe('half');
});

it('accepts a tap immediately after a swipe with or without a compatibility click', () => {
  const { send, grip, root } = mount();
  send('pointerdown', 400, 0);
  send('pointermove', 300, 60);
  send('pointerup', 300, 75);
  expect(root.dataset['position']).toBe('half');
  for (const [id, expected] of [
    [2, 'map'],
    [3, 'half'],
  ] as const) {
    for (const type of ['pointerdown', 'pointerup']) {
      grip.dispatchEvent(
        new PointerEvent(type, { pointerType: 'touch', pointerId: id, isPrimary: true }),
      );
    }
    expect(root.dataset['position']).toBe(expected);
    // A browser can target the follow-up click at the newly revealed content.
    expect(grip.dispatchEvent(new Event('touchend', { cancelable: true }))).toBe(false);
    if (id === 3) grip.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(root.dataset['position']).toBe(expected);
  }
});

it('a long press settles by distance and a late flick by speed', () => {
  const { send, root } = mount(false);
  root.style.maxHeight = '500px';
  send('pointerdown', 400, 0);
  send('pointermove', 350, 100);
  send('pointerup', 350, 340);
  expect(root.dataset['position']).toBe('map');
  send('pointerdown', 400, 500);
  send('pointermove', 380, 500);
  send('pointermove', 380, 850);
  send('pointermove', 350, 860);
  send('pointerup', 350, 870);
  expect(root.dataset['position']).toBe('half');
  send('pointerdown', 100, 900);
  send('pointerup', 100, 910);
  expect(root.dataset['position']).toBe('half');
  // A short pull from a compact Half view must not snap to Map (#2460).
  root.style.setProperty('--sheet-half-height', '180px');
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 340, 180));
  send('pointerdown', 400, 1000);
  send('pointermove', 422, 1100);
  send('pointerup', 422, 1400);
  expect(root.dataset['position']).toBe('half');
});

it('moves the original figure and controls across breakpoints without duplicate handles', async () => {
  const resize = phone();
  const chart = element('div');
  const details = element('div');
  const root = scienceBar(chart, details, [], [], ['Period']);
  document.body.append(root);
  root.setAttribute('data-following', '');
  const figure = element('figure', { class: 'finds-figure' });
  chart.append(figure);
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(root.dataset['position']).toBe('map');
  root.removeAttribute('data-following');
  figure.hidden = true;
  figure.hidden = false;
  await vi.waitFor(() => {
    expect(root.dataset['position']).toBe('half');
  });
  resize(false);
  expect(details.parentNode).toBe(root);
  resize(true);
  expect(root.querySelectorAll('.deep-handle')).toHaveLength(1);
  expect(root.querySelector('.science-body .finds-figure')).toBe(figure);
});

it('restores the desktop panel location when leaving the mobile layout', () => {
  const resize = phone();
  const app = element('div');
  joinGlobePanels(app, element('section'), 1);
  const column = app.querySelector<HTMLElement>('.globe-panels');
  if (!column) throw new Error('missing panel');
  expect(column.dataset['position']).toBe('half');
  resize(false);
  column.style.translate = '30px 12px';
  column.classList.add('is-folded');
  resize(true);
  expect(column.classList.contains('is-folded')).toBe(false);
  resize(false);
  expect(column.style.translate).toBe('30px 12px');
  expect(column.classList.contains('is-folded')).toBe(true);
});

it('says a panel’s line for the place on the strip while the panels are put away (#2403)', () => {
  const resize = phone();
  const app = element('div');
  const [first, second] = [element('section'), element('section')];
  joinGlobePanels(app, first, 1);
  joinGlobePanels(app, second, 2);
  const column = app.querySelector<HTMLElement>('.globe-panels');
  const strip = column?.querySelector<HTMLButtonElement>('.sheet-toggle');
  if (!column || !strip) throw new Error('missing panel');
  const heard = vi.fn();
  column.addEventListener('panels-line', heard);
  // Open, the strip puts the panels away; a line waits.
  sayOnStrip(second, '51.5°N 0.1°E in 2050 · +1.5°C warmer');
  expect(strip.textContent).toBe('Show map ↓');
  expect(strip.classList.contains('says-line')).toBe(false);
  strip.click();
  expect(column.dataset['position']).toBe('map');
  expect(strip.querySelector('.sheet-says')?.textContent).toBe(
    '51.5°N 0.1°E in 2050 · +1.5°C warmer',
  );
  expect(strip.textContent).toBe('51.5°N 0.1°E in 2050 · +1.5°C warmerMore about here ↑');
  expect(strip.classList.contains('says-line')).toBe(true);
  // The line follows the pin and the year, and is told once per change.
  sayOnStrip(second, '51.5°N 0.1°E in 2060 · +1.9°C warmer');
  sayOnStrip(second, '51.5°N 0.1°E in 2060 · +1.9°C warmer');
  expect(heard).toHaveBeenCalledTimes(2);
  expect(strip.querySelector('.sheet-says')?.textContent).toContain('in 2060');
  sayOnStrip(second, 'Final energy · 2023 · W/person\nDNK 2,830\nSWE 3,778');
  expect(strip.querySelectorAll('.sheet-says span')).toHaveLength(2);
  expect(strip.textContent).toContain('SWE 3,778');
  // With nothing to say, the strip has its usual words.
  sayOnStrip(second, null);
  expect(strip.textContent).toBe('Show panels ↑');
  expect(strip.classList.contains('says-line')).toBe(false);
  sayOnStrip(first, 'A line');
  expect(strip.querySelector('.sheet-says')?.textContent).toBe('A line');
  // A tap opens the rest, as before.
  strip.click();
  expect(column.dataset['position']).toBe('half');
  expect(strip.textContent).toBe('Show map ↓');
  // Beside the globe on a wide screen there is no strip to say it on.
  resize(false);
  sayOnStrip(first, 'Another');
  expect(column.querySelector('.sheet-says')).toBeNull();
});

it('pulls a sheet by a handle that holds buttons, leaving a tap to the button under it', () => {
  const button = element('button', { type: 'button' }, 'Arms');
  const handle = element('div', {}, button);
  const root = element('section', {}, handle);
  document.body.append(root);
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 340, 40));
  const capture = vi.fn();
  handle.setPointerCapture = capture;
  const settle = vi.fn();
  const tapped = vi.fn();
  button.addEventListener('click', tapped);
  dragSheet({
    root,
    handle,
    heights: () => ({ map: 40, half: 400, full: 700 }),
    position: () => 'map',
    settle,
    late: true,
  });
  function send(type: string, y: number, t: number) {
    const event = new PointerEvent(type, {
      clientY: y,
      isPrimary: true,
      pointerId: 1,
      bubbles: true,
    });
    Object.defineProperty(event, 'timeStamp', { value: t });
    button.dispatchEvent(event);
  }
  // A tap: the pointer is never held, and the click is the button's.
  send('pointerdown', 600, 0);
  send('pointerup', 600, 80);
  // The topics have their own buttons and need the ordinary tap.
  expect(button.dispatchEvent(new Event('touchend', { cancelable: true, bubbles: true }))).toBe(
    true,
  );
  button.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
  expect(capture).not.toHaveBeenCalled();
  expect(tapped).toHaveBeenCalledOnce();
  expect(settle).not.toHaveBeenCalled();
  // A slow pull up: held once it moves, the sheet follows, and no button is pressed.
  send('pointerdown', 600, 1000);
  send('pointermove', 400, 1300);
  expect(capture).toHaveBeenCalledOnce();
  expect(root.style.height).toBe('240px');
  // On touch the button releases its implicit capture as the row takes over.
  send('lostpointercapture', 400, 1301);
  expect(settle).not.toHaveBeenCalled();
  send('pointermove', 250, 1700);
  expect(root.style.height).toBe('390px');
  send('pointerup', 250, 2000);
  expect(settle).toHaveBeenLastCalledWith('half');
  button.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
  expect(tapped).toHaveBeenCalledOnce();
  // A phone can omit the click just after a swipe. The tap still reaches the
  // button, including when it starts on the icon inside it.
  const icon = element('span', {});
  button.append(icon);
  for (const type of ['pointerdown', 'pointerup']) {
    icon.dispatchEvent(
      new PointerEvent(type, {
        pointerType: 'touch',
        pointerId: 2,
        isPrimary: true,
        bubbles: true,
      }),
    );
  }
  expect(tapped).toHaveBeenCalledTimes(2);
  expect(icon.dispatchEvent(new Event('touchend', { cancelable: true, bubbles: true }))).toBe(
    false,
  );
  button.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
  expect(tapped).toHaveBeenCalledTimes(2);
  // The row scrolled sideways instead: the browser takes the gesture, and the sheet stays.
  send('pointerdown', 600, 3000);
  send('pointermove', 560, 3100);
  send('pointercancel', 560, 3150);
  expect(settle).toHaveBeenLastCalledWith('map');
});
