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

  it('links to the official museum viewer in a separate tab and preserves it across refreshes', () => {
    const card = opened();
    const viewer = card.dialog.querySelector<HTMLAnchorElement>('.feather-specimen-viewer a');
    expect(viewer?.href).toBe(
      'https://sketchfab.com/3d-models/archaeopteryx-fossil-cast-eea4d66eaad34adb80969d9939835d05',
    );
    expect(viewer?.target).toBe('_blank');
    expect(viewer?.rel).toBe('noopener noreferrer');
    expect(viewer?.textContent).toContain('opens a new tab');
    expect(card.dialog.querySelector('iframe')).toBeNull();
    card.show({ title: 'Berlin Archaeopteryx', facts: [], links: [], model: BERLIN_SPECIMEN });
    expect(card.dialog.querySelector('.feather-specimen-viewer a')).toBe(viewer);
  });

  it('keeps the source links and card usable when the photo fails', () => {
    const { dialog } = opened();
    dialog.querySelector('img')?.dispatchEvent(new Event('error'));
    expect(dialog.textContent).toContain('photograph could not be loaded');
    expect(dialog.querySelector('a')?.href).toContain('commons.wikimedia.org');
    expect(dialog.querySelector('.feather-specimen-viewer a')).not.toBeNull();
    expect(dialog.textContent).toContain('Explore cast in 3D');
  });

  it('removes the specimen content when the card closes or switches specimens', () => {
    const card = opened();
    const content = card.dialog.querySelector('.feather-specimen');
    card.dialog.close();
    card.dialog.dispatchEvent(new Event('close'));
    expect(content?.isConnected).toBe(false);
    expect(card.dialog.querySelector('.feather-specimen')).toBeNull();
    card.show({ title: 'Berlin Archaeopteryx', facts: [], links: [], model: BERLIN_SPECIMEN });
    expect(card.dialog.querySelector('iframe')).toBeNull();
    card.show({ title: 'Another fossil', facts: [], links: [] });
    expect(card.dialog.querySelector('.feather-specimen')).toBeNull();
  });
});
