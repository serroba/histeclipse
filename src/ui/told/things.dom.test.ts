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

function mounted(hold?: () => (() => void) | undefined) {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const resized = vi.fn();
  container.addEventListener('science-resize', resized);
  const tell = mountThings(container, hold);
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

  it('Given Escape, Then it is put away as with its button, unless a menu or a dialog has the key', async () => {
    const { container, tell, corner, shown } = mounted();
    const press = (at: Element, taken = false) => {
      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      if (taken) event.preventDefault();
      at.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const open = () => corner()?.hasAttribute('data-open');
    tell('a', thing('Webb'));
    await shown('Webb');
    const menu = document.createElement('button');
    document.body.append(menu);
    expect(press(menu)).toBe(false);
    press(container, true);
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    expect(press(container)).toBe(false);
    dialog.remove();
    expect(open()).toBe(true);
    // The camera is on it: its name stays, with the reader at the button that opens it again.
    corner()?.querySelector<HTMLElement>('h3')?.focus();
    expect(press(container)).toBe(true);
    expect(open()).toBe(false);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('About Webb');
    expect(press(container)).toBe(false);
    tell('b', thing('A comet', {}, false));
    await shown('A comet');
    expect(press(document.body)).toBe(true);
    tell('a', null);
    expect(corner()).toBeNull();
    expect(press(document.body)).toBe(false);
  });

  it('Given what asked for it hidden by it, Then the reader is at its name', async () => {
    const { container, tell, shown } = mounted();
    const asked = document.createElement('button');
    container.append(asked);
    asked.focus();
    tell('a', thing('Webb'));
    await shown('Webb');
    expect(document.activeElement).toBe(asked);
    vi.spyOn(asked, 'checkVisibility').mockReturnValue(false);
    tell('b', thing('Hubble'));
    await shown('Hubble');
    expect(document.activeElement?.textContent).toBe('Hubble');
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

  it('Given what leads its card, its age and an impression, Then each has its place, and nothing empty is folded', async () => {
    const { tell, corner, shown } = mounted();
    const guide = document.createElement('p');
    guide.textContent = 'Where the journey goes next.';
    const vignette = { asset: 'chicxulub', alt: 'A flash', caption: 'Seen from offshore.' };
    tell('a', thing('Archaeopteryx', { guide: [guide], fossilAge: '150 Ma', vignette }));
    await shown('Archaeopteryx');
    expect(corner()?.querySelector('.thing-age')?.textContent).toBe('150 Ma');
    expect(corner()?.querySelector('.heart-body')?.firstElementChild).toBe(guide);
    expect(corner()?.querySelector('.event-vignette img')?.getAttribute('alt')).toBe('A flash');
    const bare = { title: 'Loading', facts: [], links: [] };
    tell('a', { key: 'Archaeopteryx', card: bare });
    expect(corner()?.querySelector('details')).toBeNull();
    expect(corner()?.querySelector('.thing-age')).toBeNull();
  });

  it('Given deep time playing, Then it waits while the thing is read, and plays on when asked', async () => {
    const play = vi.fn();
    const hold = vi.fn<() => (() => void) | undefined>(() => play);
    const { tell, corner, shown, button } = mounted(hold);
    tell('a', thing('Chicxulub', {}, false));
    await shown('Chicxulub');
    expect(hold).toHaveBeenCalledOnce();
    // How it was dated is a step within it: still held, from its top, the reader's place kept.
    button('Put away')?.focus();
    tell('a', { key: 'Chicxulub', card: card({ title: 'Argon' }) });
    expect(hold).toHaveBeenCalledOnce();
    expect(document.activeElement?.textContent).toBe('Argon');
    button('Resume')?.click();
    expect(play).toHaveBeenCalledOnce();
    expect(corner()).toBeNull();

    // One the camera is on folds to its name instead. With nothing playing there is no button.
    tell('a', thing('Popigai'));
    button('Resume')?.click();
    expect(play).toHaveBeenCalledTimes(2);
    expect(corner()?.hasAttribute('data-open')).toBe(false);
    expect(button('Resume')).toBeUndefined();
    hold.mockReturnValue(undefined);
    tell('a', thing('Manicouagan'));
    expect(button('Resume')).toBeUndefined();
  });

  it('Given the same model told again, Then it is kept as it stands; another takes its place', async () => {
    const { tell, corner, shown } = mounted();
    const stop = vi.fn();
    const mount = vi.fn(() => stop);
    const model = { label: 'A core', caption: 'Drawn from its dates', mount };
    tell('a', thing('Core', { model }));
    await shown('Core');
    await vi.waitFor(() => {
      expect(mount).toHaveBeenCalledOnce();
    });
    const figure = corner()?.querySelector('.marker-card-model');
    tell('a', thing('Core', { model, note: 'Its photo came.' }));
    expect(corner()?.querySelector('.marker-card-model')).toBe(figure);
    expect(stop).not.toHaveBeenCalled();
    tell('a', thing('Core', { model: { ...model, label: 'Another' } }));
    expect(stop).toHaveBeenCalledOnce();
    await vi.waitFor(() => {
      expect(mount).toHaveBeenCalledTimes(2);
    });
  });

  it('Given a step within a story, Then the way back stands over its name, and not among the ways on', async () => {
    const { tell, corner, button, shown } = mounted();
    const run = vi.fn();
    tell(
      'a',
      thing('How was this dated?', {
        related: [
          { label: 'Back to Webb', explain: 'The card this came from.', run, back: true },
          { label: 'The time ladder', explain: 'Every clock’s reach.', run: vi.fn() },
        ],
      }),
    );
    await shown('How was this dated?');
    expect(corner()?.querySelector('.thing-name')?.textContent).toContain('Back to Webb');
    expect(corner()?.querySelector('.heart-body')?.textContent).not.toContain('Back to Webb');
    button('Back to Webb')?.click();
    expect(run).toHaveBeenCalledOnce();
  });

  it('Given the corner folded, When the reader comes upon another, Then it stays folded; one asked for opens it', async () => {
    const { tell, corner, button, shown } = mounted();
    tell('a', thing('Webb'));
    await shown('Webb');
    button('Put away')?.click();
    tell('a', { ...thing('Hubble'), quiet: true });
    await shown('Hubble');
    expect(corner()?.hasAttribute('data-open')).toBe(false);
    tell('a', thing('Kepler'));
    await shown('Kepler');
    expect(corner()?.hasAttribute('data-open')).toBe(true);
  });

  it('opens a step within a story in full, and the story itself folded again', async () => {
    const { tell, corner, shown } = mounted();
    const note = 'From its record.';
    const step = (label: string) => ({ label, explain: '', run: vi.fn() });
    const ways = ['One', 'Two', 'Three'].map(step);
    const related = [...ways, { ...step('Back to Webb'), back: true as const }];
    const open = () => [...(corner()?.querySelectorAll('details') ?? [])].map((each) => each.open);
    tell('a', thing('Webb', { note, related: ways }));
    await shown('Webb');
    expect(open()).toEqual([false, false]);
    const model = { label: 'A clock', caption: 'How it ticks.', mount: () => vi.fn() };
    tell('a', { ...thing('How was this dated?', { note, related, model }), key: 'Webb' });
    await shown('How was this dated?');
    expect(open()).toEqual([true, true]);
    // Its drawing comes before its words.
    expect(corner()?.querySelector('.heart-body')?.firstElementChild?.tagName).toBe('FIGURE');
    tell('a', thing('Webb', { note, related: ways }));
    await shown('Webb');
    expect(open()).toEqual([false, false]);
  });

  it('keeps as many facts in sight as it is asked to, the rest under More about it', async () => {
    const { tell, corner, shown } = mounted();
    tell('a', { ...thing('Webb', { note: 'From its record.' }), inSight: 2 });
    await shown('Webb');
    const inSight = [...(corner()?.querySelectorAll('.heart-body > p') ?? [])];
    expect(inSight.map((each) => each.textContent)).toEqual([
      'The largest in space.',
      'Size 6.5 m',
    ]);
  });
});
