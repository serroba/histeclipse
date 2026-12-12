// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';

import { createMarkerCard } from '../../ui/markerCard';
import { BERLIN_SPECIMEN } from './specimen';

afterEach(() => {
  document.body.replaceChildren();
});

describe('the Berlin Archaeopteryx specimen', () => {
  function opened() {
    const card = createMarkerCard();
    document.body.append(card.dialog);
    card.show({ title: 'Berlin Archaeopteryx', facts: [], links: [], model: BERLIN_SPECIMEN });
    return card;
  }

  it('shows a local photograph with its credit and licence, distinguishing the cast', () => {
    const { dialog } = opened();
    const image = dialog.querySelector('img');
    expect(image?.getAttribute('src')).toContain('pictures/feathers/archaeopteryx-berlin.webp');
    expect(image?.alt).toContain('feather impressions');
    expect(image?.loading).toBe('lazy');
    expect(dialog.textContent).toContain('MB.Av.101');
    expect(dialog.textContent).toContain('DUNUC 2704');
    expect(dialog.textContent).toContain('not a scan of the original');
    expect(
      dialog.querySelector('a[href="https://creativecommons.org/licenses/by-sa/3.0/"]'),
    ).not.toBeNull();
    expect(dialog.textContent).toContain('H. Raab');
    expect(dialog.textContent).toContain('CC0');
    expect(dialog.querySelector('.marker-card-model-view')?.getAttribute('role')).toBe('group');
  });

  it('loads no external viewer until requested, and keeps one viewer across card refreshes', () => {
    const card = opened();
    expect(card.dialog.querySelector('iframe')).toBeNull();
    card.dialog.querySelector<HTMLButtonElement>('.feather-specimen button')?.click();
    const frame = card.dialog.querySelector('iframe');
    expect(frame?.src).toBe('https://sketchfab.com/models/eea4d66eaad34adb80969d9939835d05/embed');
    expect(frame?.title).toContain('University of Dundee');
    expect(frame?.getAttribute('sandbox')).toBe(
      'allow-scripts allow-same-origin allow-pointer-lock',
    );
    expect(frame?.getAttribute('referrerpolicy')).toBe('no-referrer');
    card.show({ title: 'Berlin Archaeopteryx', facts: [], links: [], model: BERLIN_SPECIMEN });
    expect(card.dialog.querySelector('iframe')).toBe(frame);
    expect(card.dialog.querySelectorAll('iframe')).toHaveLength(1);
  });

  it('keeps the source links and card usable when the photo fails', () => {
    const { dialog } = opened();
    dialog.querySelector('img')?.dispatchEvent(new Event('error'));
    expect(dialog.textContent).toContain('photograph could not be loaded');
    expect(dialog.querySelector('a')?.href).toContain('commons.wikimedia.org');
    expect(dialog.querySelector('.feather-specimen button')).not.toBeNull();
    expect(dialog.textContent).toContain('Open the model on Sketchfab');
  });

  it('removes the external viewer when the card closes or switches specimens', () => {
    const card = opened();
    card.dialog.querySelector<HTMLButtonElement>('.feather-specimen button')?.click();
    const frame = card.dialog.querySelector('iframe');
    card.dialog.dispatchEvent(new Event('close'));
    expect(frame?.isConnected).toBe(false);
    expect(card.dialog.querySelector('.feather-specimen')).toBeNull();
    card.show({ title: 'Berlin Archaeopteryx', facts: [], links: [], model: BERLIN_SPECIMEN });
    expect(card.dialog.querySelector('iframe')).toBeNull();
    card.show({ title: 'Another fossil', facts: [], links: [] });
    expect(card.dialog.querySelector('.feather-specimen')).toBeNull();
  });
});
