// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MarkerCardContent } from '../markerCard';
import type { CardPictures } from '../pictureStrip';
import { mountThings, type Thing } from './things';

const PICTURES: CardPictures = {
  heading: 'Pictures it took',
  source: 'ESA/Webb',
  licence: 'CC BY 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  pictures: ['The Cosmic Cliffs', 'The Pillars'].map((title) => ({
    title,
    about: `What ${title} shows`,
    alt: title,
    credit: 'NASA',
    released: '12 July 2022',
    page: 'https://esawebb.org/images/a/',
    thumb: `/${title}-thumb.webp`,
    large: `/${title}.webp`,
    width: 1280,
    height: 741,
  })),
};

const card = (more: Partial<MarkerCardContent> = {}): MarkerCardContent => ({
  title: 'Webb',
  facts: [
    ['What', 'The largest in space.'],
    ['Size', '6.5 m'],
  ],
  links: [{ label: 'ESA', href: 'https://esawebb.org/' }],
  note: 'From its record.',
  ...more,
});
const thing = (key: string, more: Partial<MarkerCardContent> = {}, stays = true): Thing => ({
  key,
  card: card({ title: key, ...more }),
  stays,
});

function mounted() {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const resized = vi.fn();
  container.addEventListener('science-resize', resized);
  const tell = mountThings(container);
  const corner = () => container.querySelector<HTMLElement>('.thing-notes');
  const button = (name: string) =>
    [...container.querySelectorAll('button')].find(
      (each) => each.getAttribute('aria-label') === name || each.textContent === name,
    );
  /** Told once the corner has loaded. */
  const shown = (title: string) =>
    vi.waitFor(() => {
      expect(corner()?.querySelector('h3')?.textContent).toBe(title);
    });
  return { container, tell, corner, button, shown, resized };
}

describe('a thing told of beside the view', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('Given nothing told, Then there is no corner; told of and then not, none either', async () => {
    const { tell, corner, shown } = mounted();
    tell('a', null);
    expect(corner()).toBeNull();
    tell('a', thing('Webb'));
    await shown('Webb');
    tell('a', null);
    expect(corner()).toBeNull();
    tell('a', null);
    expect(corner()).toBeNull();
  });

  it('Given a thing the camera is on, Then it is told, folds to its name, and opens again', async () => {
    const { tell, corner, shown, button, resized } = mounted();
    tell('a', thing('Webb'));
    await shown('Webb');
    expect(corner()?.hasAttribute('data-open')).toBe(true);
    expect(corner()?.querySelector('p')?.textContent).toBe('The largest in space.');
    // The rest, with its sources, is folded under it.
    const more = corner()?.querySelector('details');
    expect(more?.open).toBe(false);
    expect(more?.textContent).toContain('6.5 m');
    expect(more?.textContent).toContain('From its record.');
    expect(more?.querySelector('a')?.href).toBe('https://esawebb.org/');

    resized.mockClear();
    button('Put away')?.click();
    expect(corner()?.hasAttribute('data-open')).toBe(false);
    expect(resized).toHaveBeenCalledOnce();
    button('About Webb')?.click();
    expect(corner()?.hasAttribute('data-open')).toBe(true);
  });

  it('Given a thing only looked at, When it is put away, Then it goes, and what was told before is back', async () => {
    const { tell, corner, shown, button } = mounted();
    const away = vi.fn();
    tell('a', thing('Webb'));
    tell('b', { ...thing('Halley', {}, false), away });
    await shown('Halley');
    button('Put away')?.click();
    expect(away).toHaveBeenCalledOnce();
    expect(corner()?.querySelector('h3')?.textContent).toBe('Webb');
  });

  it('Given one only tapped, When another is, Then it gives way, and does not come back after', async () => {
    const { tell, corner, button, shown } = mounted();
    const away = vi.fn();
    tell('a', { ...thing('Halley', {}, false), away });
    await shown('Halley');
    tell('b', thing('Vesta', {}, false));
    await shown('Vesta');
    expect(away).toHaveBeenCalledOnce();
    button('Put away')?.click();
    expect(corner()).toBeNull();
  });

  it('Given the same thing told again with more known, Then what was open stays open, and its turn is kept', async () => {
    const { tell, corner, shown } = mounted();
    tell('a', thing('Webb'));
    await shown('Webb');
    const more = corner()?.querySelector('details');
    if (more) more.open = true;
    tell('a', thing('Webb', { pictures: PICTURES }));
    expect(corner()?.querySelector('details')?.open).toBe(true);
    expect(corner()?.querySelectorAll('.thing-pictures li')).toHaveLength(2);
    tell('b', thing('Halley'));
    expect(corner()?.querySelector('details')?.open).toBe(false);
    tell('a', thing('Webb'));
    expect(corner()?.querySelector('h3')?.textContent).toBe('Halley');
  });

  it('Given its pictures, When one is picked, Then it is shown in place with its credit, and put away again', async () => {
    const { tell, corner, shown, button } = mounted();
    tell('a', thing('Webb', { pictures: PICTURES }));
    await shown('Webb');
    const figure = corner()?.querySelector<HTMLElement>('.thing-picture');
    expect(figure?.hidden).toBe(true);
    expect(figure?.querySelector('img')).toBeNull();
    button('The Pillars')?.click();
    expect(figure?.hidden).toBe(false);
    expect(figure?.querySelector('img')?.getAttribute('src')).toBe('/The Pillars.webp');
    expect(figure?.textContent).toContain('NASA');
    expect(figure?.textContent).toContain('CC BY 4.0');
    expect(button('The Pillars')?.getAttribute('aria-pressed')).toBe('true');
    button('The Pillars')?.click();
    expect(figure?.hidden).toBe(true);
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('Given ways on, Then two come first and the rest under their own heading', async () => {
    const { tell, corner, shown, button } = mounted();
    const runs = ['one', 'two', 'three', 'four'].map(() => vi.fn());
    const [action, ...related] = ['one', 'two', 'three', 'four'].map((label, k) => ({
      label,
      explain: '',
      run: () => {
        runs[k]?.();
      },
    }));
    tell('a', thing('Webb', { ...(action ? { action } : {}), related }));
    await shown('Webb');
    button('one')?.click();
    expect(runs[0]).toHaveBeenCalledOnce();
    const waysOn = [...(corner()?.querySelectorAll('button') ?? [])].map((b) => b.textContent);
    expect(waysOn.slice(-2).join()).toMatch(/three.*four/);
  });

  it('Given a model or chart, Then it is drawn once in the page, and stopped when it goes', async () => {
    const { tell, shown, container } = mounted();
    const stop = vi.fn();
    const mount = vi.fn((host: HTMLElement) => {
      expect(host.isConnected).toBe(true);
      return stop;
    });
    const model = { label: 'A chart', caption: 'How it was made', mount };
    tell('a', thing('Gaia', { model, facts: [['Found', 'A star']] }));
    await shown('Gaia');
    await vi.waitFor(() => {
      expect(mount).toHaveBeenCalledOnce();
    });
    // What is told first says what it is, unless that is what the thing is.
    expect(container.querySelector('.thing-story p')?.textContent).toBe('Found A star');
    tell('a', null);
    expect(stop).toHaveBeenCalledOnce();
    // Gone before it was drawn: never drawn.
    tell('a', thing('Gaia', { model: { ...model, controls: true } }));
    tell('a', null);
    await Promise.resolve();
    expect(mount).toHaveBeenCalledOnce();
  });

  it('Given a list of its own, Then it stands under its title, and is told of when put away', async () => {
    const { tell, corner, shown, button } = mounted();
    const away = vi.fn();
    const list = document.createElement('ul');
    tell('list', { key: 'list', title: 'Telescopes', body: [list], away });
    await shown('Telescopes');
    expect(corner()?.contains(list)).toBe(true);
    button('Put away')?.click();
    expect(away).toHaveBeenCalledOnce();
    expect(corner()).toBeNull();
  });
});
