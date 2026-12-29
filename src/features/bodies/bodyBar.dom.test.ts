// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createBodyBar } from './bodyBar';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.replaceChildren();
});

it('updates the map key, credits and story without carrying them over to another body', () => {
  const body = createBodyBar(document.createElement('button'));
  const moon = { name: 'The Moon', text: 'Full Moon' };
  const key = body.root.querySelector('.body-key');
  body.render({
    ...moon,
    picture: 'Lunar Reconnaissance Orbiter',
    key: {
      gradient: 'linear-gradient(black, white)',
      ticks: [
        { label: '−8 km', at: 0 },
        { label: '+8 km', at: 1 },
      ],
      note: 'LOLA heights',
    },
  });
  expect(key?.getAttribute('aria-label')).toContain('height from −8 km to +8 km');
  expect(body.root.querySelector('.body-bar-picture')?.textContent).toContain('Orbiter');
  body.render({
    ...moon,
    key: {
      swatches: [{ kind: 'Highlands', place: 'Tycho', colour: '#eee' }],
      note: 'Enhanced colour',
    },
  });
  expect(key?.getAttribute('aria-label')).toBe('Colour key: Highlands. Enhanced colour');
  expect(key?.querySelector('.body-key-ticks')?.hasAttribute('hidden')).toBe(true);
  expect(key?.querySelector('li')?.textContent).toBe('Highlands (Tycho)');
  body.render({ name: 'Enceladus', text: 'A moon of Saturn', about: 'Ice volcanoes' });
  expect(key?.hasAttribute('hidden')).toBe(true);
  expect(body.root.querySelector('.body-bar-picture')?.hasAttribute('hidden')).toBe(true);
  expect(body.root.querySelector('.body-bar-about')?.textContent).toBe('Ice volcanoes');
});

it('keeps the body and its clock together across visits, independently of Earth’s panels', () => {
  const media = window.matchMedia('(max-width:760px)');
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  const phone = vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  localStorage.setItem('histeclipse.mobile.time', 'map');
  const bar = document.createElement('div');
  const clock = document.createElement('input');
  const book = document.createElement('button');
  const body = createBodyBar(book);
  bar.append(body.root, clock);
  document.body.append(bar);
  const toggle = () => bar.querySelector<HTMLButtonElement>('.sheet-toggle');
  expect(toggle()).toBeNull();
  body.render({ name: 'Saturn', text: 'In the evening sky' });
  expect(bar.dataset['position']).toBe('half');
  const grip = toggle();
  expect(grip?.textContent).toContain('Saturn');
  grip?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
  expect(bar.dataset['position']).toBe('full');
  grip?.click();
  body.render({ name: 'Enceladus', text: 'A moon of Saturn' });
  expect(toggle()).toBe(grip);
  expect(grip?.getAttribute('aria-label')).toContain('Enceladus');
  expect(bar.dataset['position']).toBe('map');
  body.render(null);
  expect(toggle()).toBeNull();
  expect(bar.dataset['position']).toBeUndefined();
  expect(bar.lastElementChild).toBe(clock);

  body.render({ name: 'Pluto', text: 'A dwarf planet' });
  expect(bar.dataset['position']).toBe('map');
  toggle()?.click();
  expect(bar.dataset['position']).toBe('full');
  phone.mockReturnValue(false);
  media.dispatchEvent(new Event('change'));
  expect(toggle()).toBeNull();
  expect(bar.dataset['position']).toBeUndefined();
  expect(body.root.textContent.trim()).toBe('Pluto A dwarf planet');
  expect(body.root.contains(book)).toBe(true);
  phone.mockReturnValue(true);
  media.dispatchEvent(new Event('change'));
  expect(bar.querySelectorAll('.science-head')).toHaveLength(1);
  expect(bar.dataset['position']).toBe('full');
  expect(localStorage.getItem('histeclipse.mobile.time')).toBe('map');
  expect(localStorage.getItem('histeclipse.mobile.panels')).toBeNull();
});
