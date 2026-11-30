// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, momentFromDate, type ViewState } from '../../state/viewState';
import { atEarthrisePhoto, createEarthriseMoment, EARTHRISE_PHOTO } from './earthriseMoment';

const NOW = new Date(Date.UTC(2026, 11, 1, 12));

function at(date: Date, change: Partial<ViewState> = {}): ViewState {
  return { ...defaultViewState(NOW), view: 'earthrise', time: momentFromDate(date), ...change };
}

const minutes = (n: number): Date => new Date(EARTHRISE_PHOTO.getTime() + n * 60_000);

describe('Apollo 8’s Earthrise (#1464)', () => {
  it('Given the moment of the photograph, give or take half an hour, Then the view is at it; not beyond', () => {
    expect(atEarthrisePhoto(at(EARTHRISE_PHOTO))).toBe(true);
    expect(atEarthrisePhoto(at(minutes(-29)))).toBe(true);
    expect(atEarthrisePhoto(at(minutes(29)))).toBe(true);
    expect(atEarthrisePhoto(at(minutes(31)))).toBe(false);
    expect(atEarthrisePhoto(at(NOW))).toBe(false);
  });

  it('Given the Earthrise view on another day, Then its button goes to 16:40 UT on 24 December 1968, and asks for no picture', () => {
    const go = vi.fn<(change: (state: ViewState) => ViewState) => void>();
    const moment = createEarthriseMoment('/base/', go);
    moment.render(at(NOW));
    expect(moment.root.hidden).toBe(false);
    const button = moment.root.querySelector<HTMLButtonElement>('.earthrise-go');
    const photo = moment.root.querySelector<HTMLElement>('.earthrise-photo');
    expect(button?.hidden).toBe(false);
    expect(photo?.hidden).toBe(true);
    expect(moment.root.querySelector('img')?.getAttribute('src')).toBeNull();
    button?.click();
    const change = go.mock.calls[0]?.[0];
    const after = change?.(at(NOW));
    expect(after?.time).toEqual(momentFromDate(new Date(Date.UTC(1968, 11, 24, 16, 40))));
    expect(after?.view).toBe('earthrise');
    expect(after === undefined ? false : atEarthrisePhoto(after)).toBe(true);
  });

  it('Given the moment, Then the photograph shows with whose it is, and opens larger with how the view differs', () => {
    const moment = createEarthriseMoment('/base/', vi.fn());
    moment.render(at(EARTHRISE_PHOTO));
    const photo = moment.root.querySelector<HTMLElement>('.earthrise-photo');
    expect(photo?.hidden).toBe(false);
    expect(moment.root.querySelector<HTMLButtonElement>('.earthrise-go')?.hidden).toBe(true);
    expect(photo?.textContent).toContain('Bill Anders');
    expect(photo?.textContent).toContain('NASA, public domain');
    expect(photo?.querySelector('img')?.getAttribute('src')).toBe(
      '/base/pictures/apollo8/as08-14-2383-thumb.webp',
    );
    const dialog = moment.root.querySelector('dialog');
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    if (dialog !== null) dialog.showModal = showModal;
    moment.root.querySelector<HTMLButtonElement>('.earthrise-thumb')?.click();
    expect(showModal).toHaveBeenCalled();
    expect(dialog?.querySelector('img')?.getAttribute('src')).toBe(
      '/base/pictures/apollo8/as08-14-2383.webp',
    );
    expect(dialog?.textContent).toContain('115.6° east, 0.4° south');
    expect(dialog?.querySelector('a')?.getAttribute('href')).toBe(
      'https://images.nasa.gov/details/as08-14-2383',
    );
  });

  it('Given another viewpoint, the sky, or deep time, Then nothing shows, and an open picture closes', () => {
    const moment = createEarthriseMoment('/base/', vi.fn());
    moment.render(at(EARTHRISE_PHOTO));
    const dialog = moment.root.querySelector('dialog');
    const close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    if (dialog !== null) {
      dialog.setAttribute('open', '');
      dialog.close = close;
    }
    moment.render(at(EARTHRISE_PHOTO, { view: 'free' }));
    expect(moment.root.hidden).toBe(true);
    expect(close).toHaveBeenCalledTimes(1);
    moment.render(at(EARTHRISE_PHOTO, { mode: 'sky' }));
    expect(moment.root.hidden).toBe(true);
    moment.render(at(EARTHRISE_PHOTO, { ma: 66 }));
    expect(moment.root.hidden).toBe(true);
  });

  it('Given the picture open and the time moved away, Then it closes and the button is back', () => {
    const moment = createEarthriseMoment('/base/', vi.fn());
    moment.render(at(EARTHRISE_PHOTO));
    const dialog = moment.root.querySelector('dialog');
    const close = vi.fn();
    if (dialog !== null) {
      dialog.setAttribute('open', '');
      dialog.close = close;
    }
    moment.render(at(minutes(120)));
    expect(close).toHaveBeenCalledTimes(1);
    expect(moment.root.querySelector<HTMLButtonElement>('.earthrise-go')?.hidden).toBe(false);
  });

  it('Given the picture open, Then its close button and a click outside it close it', () => {
    const moment = createEarthriseMoment('/base/', vi.fn());
    const dialog = moment.root.querySelector('dialog');
    const close = vi.fn();
    if (dialog !== null) dialog.close = close;
    moment.root.querySelector<HTMLButtonElement>('.famous-close')?.click();
    dialog?.dispatchEvent(new MouseEvent('click'));
    dialog?.querySelector('p')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(close).toHaveBeenCalledTimes(2);
  });
});

describe('where Earthrise is seen from (#1465)', () => {
  const pressed = (root: HTMLElement): (string | undefined)[] =>
    [...root.querySelectorAll<HTMLButtonElement>('.earthrise-stand')]
      .filter((button) => button.getAttribute('aria-pressed') === 'true')
      .map((button) => button.dataset['stand']);

  it('Given lunar orbit, Then it is the one pressed, with no note and Apollo 8’s way', () => {
    const moment = createEarthriseMoment('/base/', vi.fn());
    moment.render(at(NOW));
    expect(pressed(moment.root)).toEqual(['orbit']);
    expect(moment.root.querySelector<HTMLElement>('.earthrise-note')?.hidden).toBe(true);
    expect(moment.root.querySelector<HTMLButtonElement>('.earthrise-go')?.hidden).toBe(false);
  });

  it('When Mare Smythii is picked, Then the view stands there; there it says so, and Apollo 8 is not offered', () => {
    const go = vi.fn<(change: (state: ViewState) => ViewState) => void>();
    const moment = createEarthriseMoment('/base/', go);
    moment.render(at(NOW));
    const smythii = moment.root.querySelector<HTMLButtonElement>('[data-stand="smythii"]');
    expect(smythii?.textContent).toBe('Mare Smythii');
    smythii?.click();
    const change = go.mock.calls[0]?.[0];
    expect(change?.(at(NOW)).stand).toBe('smythii');
    moment.render(at(EARTHRISE_PHOTO, { stand: 'smythii' }));
    expect(pressed(moment.root)).toEqual(['smythii']);
    const note = moment.root.querySelector<HTMLElement>('.earthrise-note');
    expect(note?.hidden).toBe(false);
    expect(note?.textContent).toContain('1.5° S, 88° E');
    expect(moment.root.querySelector<HTMLButtonElement>('.earthrise-go')?.hidden).toBe(true);
    expect(moment.root.querySelector<HTMLElement>('.earthrise-photo')?.hidden).toBe(true);
  });
});
