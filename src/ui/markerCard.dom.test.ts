// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createMarkerCard, type CardModel } from './markerCard';

function model(): CardModel & { mounted: HTMLElement[]; stopped: number } {
  const made = {
    label: 'A model',
    caption: 'Built here.',
    mounted: [] as HTMLElement[],
    stopped: 0,
    mount(host: HTMLElement) {
      made.mounted.push(host);
      return () => {
        made.stopped += 1;
      };
    },
  };
  return made;
}

const card = { title: 'Webb', facts: [['Set out', '25 December 2021']] as const, links: [] };

describe('a card’s 3D model (#797)', () => {
  it('Given a card with a model, When it opens, Then the model is drawn into a labelled box with its caption', () => {
    const shown = createMarkerCard();
    document.body.append(shown.dialog);
    const webb = model();
    shown.show({ ...card, model: webb });
    const host = shown.dialog.querySelector('.marker-card-model-view');
    expect(host?.getAttribute('aria-label')).toBe('A model');
    expect(webb.mounted).toEqual([host]);
    expect(shown.dialog.querySelector('.marker-card-model figcaption')?.textContent).toBe(
      'Built here.',
    );
  });

  it('Given it is shown again with the same model, Then the view drawn is kept, not drawn anew', () => {
    const shown = createMarkerCard();
    document.body.append(shown.dialog);
    const webb = model();
    shown.show({ ...card, model: webb });
    shown.show({ ...card, model: webb, note: 'With its pictures now.' });
    expect(webb.mounted).toHaveLength(1);
    expect(webb.stopped).toBe(0);
    expect(shown.dialog.querySelectorAll('.marker-card-model')).toHaveLength(1);
  });

  it('Given another card, or the card closed, Then the model is stopped', () => {
    const shown = createMarkerCard();
    document.body.append(shown.dialog);
    const webb = model();
    shown.show({ ...card, model: webb });
    shown.show(card);
    expect(webb.stopped).toBe(1);
    expect(shown.dialog.querySelector('.marker-card-model')).toBeNull();
    shown.show({ ...card, model: webb });
    expect(webb.mounted).toHaveLength(2);
    shown.dialog.close();
    shown.dialog.dispatchEvent(new Event('close'));
    expect(webb.stopped).toBe(2);
    // Closed again, nothing is stopped twice.
    shown.dialog.dispatchEvent(new Event('close'));
    expect(webb.stopped).toBe(2);
  });

  it('Given a step that closes the card and shows another with a model, When the late close event comes, Then that model is kept', () => {
    const shown = createMarkerCard();
    document.body.append(shown.dialog);
    const ladder = model();
    shown.show(card);
    // A related step: the card closes, the next is shown, and only then the close event arrives.
    shown.dialog.close();
    shown.show({ ...card, title: 'The ladder', model: ladder });
    shown.dialog.dispatchEvent(new Event('close'));
    expect(ladder.mounted).toHaveLength(1);
    expect(ladder.stopped).toBe(0);
  });
});

describe('a marker’s card', () => {
  function opened(): ReturnType<typeof createMarkerCard> {
    const shown = createMarkerCard();
    document.body.append(shown.dialog);
    return shown;
  }

  it('Given what a source says, Then the card has its title, its facts, its picture and its note', () => {
    const shown = opened();
    shown.show({
      ...card,
      image: {
        page: 'https://example.org/photo',
        src: 'https://upload.wikimedia.org/a.jpg',
        alt: 'A crater',
        credit: 'NASA',
      },
      note: 'As the source has it.',
    });
    expect(shown.dialog.open).toBe(true);
    expect(shown.dialog.querySelector('h2')?.textContent).toBe('Webb');
    expect(shown.dialog.querySelector('dt')?.textContent).toBe('Set out');
    expect(shown.dialog.querySelector('dd')?.textContent).toBe('25 December 2021');
    expect(shown.dialog.querySelector('figcaption')?.textContent).toBe('NASA');
    expect(shown.dialog.querySelector('.marker-card-note')?.textContent).toBe(
      'As the source has it.',
    );
  });

  it('Given another card after a scrolled one, Then it starts at its top; the same card again stays put', () => {
    const shown = opened();
    shown.show(card);
    shown.dialog.scrollTop = 120;
    shown.show(card);
    expect(shown.dialog.scrollTop).toBe(120);
    shown.show({ ...card, title: 'Hubble' });
    expect(shown.dialog.scrollTop).toBe(0);
  });

  it('Given a picture its host will not serve, Then it is gone without a trace', () => {
    const shown = opened();
    shown.show({
      ...card,
      image: {
        page: 'https://example.org/photo',
        src: 'https://volcano.si.edu/a.jpg',
        alt: 'A volcano',
        credit: 'Smithsonian',
      },
    });
    shown.dialog.querySelector('img')?.dispatchEvent(new Event('error'));
    expect(shown.dialog.querySelector('.marker-card-image')).toBeNull();
  });

  it('Given a picture kept on the site itself, Then it is shown; one from anywhere else is not (#1685)', () => {
    const shown = opened();
    shown.show({
      ...card,
      image: {
        page: 'https://example.org/photo',
        src: '/pictures/finds/feathers/a.webp',
        alt: 'A fossil',
        credit: 'Fig. 1',
      },
    });
    expect(shown.dialog.querySelector('.marker-card-image img')?.getAttribute('src')).toBe(
      '/pictures/finds/feathers/a.webp',
    );
    shown.show({
      ...card,
      image: {
        page: 'https://example.org/photo',
        src: 'http://elsewhere.example/a.jpg',
        alt: '',
        credit: '',
      },
    });
    expect(shown.dialog.querySelector('.marker-card-image')).toBeNull();
    shown.show({
      ...card,
      image: { page: 'https://example.org/photo', src: 'http://[bad', alt: '', credit: '' },
    });
    expect(shown.dialog.querySelector('.marker-card-image')).toBeNull();
  });

  it('Given links, Then only web links are offered, each opening apart', () => {
    const shown = opened();
    shown.show({
      ...card,
      image: { page: 'https://example.org/photo', src: 'javascript:alert(1)', alt: '', credit: '' },
      links: [
        { label: 'NASA', href: 'https://nasa.gov/' },
        { label: 'Not a link', href: 'javascript:alert(1)' },
        { label: 'Broken', href: 'not a url' },
        { label: 'ESA', href: 'https://esa.int/' },
      ],
    });
    expect(shown.dialog.querySelector('.marker-card-image')).toBeNull();
    const links = [...shown.dialog.querySelectorAll('.marker-card-links a')];
    expect(links.map((link) => link.textContent)).toEqual(['NASA', 'ESA']);
    expect(links[0]?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(shown.dialog.querySelector('.marker-card-links')?.textContent).toBe(
      'Read more: NASA · ESA',
    );
  });

  it('Given something to do and next views, Then each closes the card first and goes', () => {
    const shown = opened();
    const run = vi.fn();
    const go = vi.fn();
    shown.show({
      ...card,
      action: { label: 'Play the impact', run },
      related: [{ label: 'Its journey', explain: 'From launch to L2', run: go }],
    });
    shown.dialog.querySelector<HTMLButtonElement>('.marker-card-action')?.click();
    expect(run).toHaveBeenCalledOnce();
    expect(shown.dialog.open).toBe(false);
    shown.dialog.showModal();
    shown.dialog.querySelector<HTMLButtonElement>('.marker-card-related button')?.click();
    expect(go).toHaveBeenCalledOnce();
    expect(shown.dialog.querySelector('.marker-card-related span')?.textContent).toBe(
      'From launch to L2',
    );
    shown.show({ ...card, related: [] });
    expect(shown.dialog.querySelector('.marker-card-related')).toBeNull();
  });

  it('Given its close button or a tap outside it, Then the card closes', () => {
    const shown = opened();
    shown.show(card);
    shown.dialog.querySelector<HTMLButtonElement>('.famous-close')?.click();
    expect(shown.dialog.open).toBe(false);
    shown.show(card);
    shown.dialog.querySelector('dl')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(shown.dialog.open).toBe(true);
    shown.dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(shown.dialog.open).toBe(false);
  });
});

it('keeps a card’s evidence and action available when its vignette fails', () => {
  const shown = createMarkerCard();
  document.body.append(shown.dialog);
  const watch = vi.fn();
  shown.show({
    ...card,
    vignette: { asset: 'example', alt: 'An illustrated event', caption: 'A reconstruction.' },
    action: { label: 'Watch', run: watch },
  });
  const image = shown.dialog.querySelector('.event-vignette img');
  expect(image?.getAttribute('alt')).toBe('An illustrated event');
  expect(image?.getAttribute('loading')).toBe('lazy');
  expect(shown.dialog.querySelector('.event-vignette figcaption')?.textContent).toBe(
    'Artist’s impression. A reconstruction.',
  );
  image?.dispatchEvent(new Event('error'));
  expect(shown.dialog.querySelector('.event-vignette')).toBeNull();
  expect(shown.dialog.textContent).toContain('25 December 2021');
  shown.dialog.querySelector<HTMLButtonElement>('.marker-card-action')?.click();
  expect(watch).toHaveBeenCalledOnce();
  shown.dialog.remove();
});

it('keeps the reading position and expanded controls when a fossil picture arrives', () => {
  const resume = vi.fn();
  const hold = vi.fn(() => resume);
  const shown = createMarkerCard(hold);
  document.body.append(shown.dialog);
  const fossil = { ...card, fossilAge: '150 Ma' };
  shown.show(fossil);
  const expand = shown.dialog.querySelector<HTMLButtonElement>('.fossil-actions button');
  const body = shown.dialog.querySelector<HTMLElement>('.marker-card-body');
  if (!expand || !body) throw Error('Missing reader');
  expand.click();
  body.scrollTop = 42;
  shown.show({
    ...fossil,
    image: {
      page: 'https://example.org/photo',
      src: '/find.webp',
      alt: 'Fossil',
      credit: 'Museum',
    },
  });
  expect(expand.getAttribute('aria-expanded')).toBe('true');
  expect(body.scrollTop).toBe(42);
  expand.click();
  expect(expand.getAttribute('aria-expanded')).toBe('false');
  shown.dialog.querySelector<HTMLButtonElement>('.fossil-actions button:last-child')?.click();
  expect(shown.dialog.open).toBe(false);
  expect(hold).toHaveBeenCalledOnce();
  expect(resume).toHaveBeenCalledOnce();
  shown.show(fossil);
  shown.dialog.close();
  expect(resume).toHaveBeenCalledOnce();
  shown.show(card);
  expect(shown.dialog.classList.contains('is-fossil')).toBe(false);
  shown.dialog.remove();
});

it('keeps the reader expanded between guided fossils and resets it for a separate find', () => {
  const shown = createMarkerCard();
  document.body.append(shown.dialog);
  const guide = document.createElement('nav');
  guide.dataset['stop'] = 'feathers:archaeopteryx-berlin';
  const fossil = { ...card, fossilAge: '147.1 Ma' };
  shown.show({ ...fossil, guide: [guide] });
  shown.dialog.querySelector<HTMLButtonElement>('.fossil-actions button')?.click();
  shown.show({ ...fossil, title: 'Wings', guide: [guide] });
  expect(shown.dialog.classList.contains('is-expanded')).toBe(true);
  shown.show({ ...fossil, title: 'Other specimen' });
  expect(shown.dialog.classList.contains('is-expanded')).toBe(false);
  shown.dialog.close();
  shown.dialog.remove();
});

it('jumps from a fossil footer to the first related question only when available', () => {
  const shown = createMarkerCard();
  document.body.append(shown.dialog);
  const fossil = { ...card, fossilAge: '17 Ma' };
  shown.show({
    ...fossil,
    related: [{ label: 'Which grasses?', explain: 'Earlier', run: vi.fn() }],
  });
  const jump = shown.dialog.querySelector<HTMLButtonElement>('.fossil-actions button:nth-child(2)');
  expect(jump?.hidden).toBe(false);
  jump?.click();
  expect(document.activeElement).toBe(shown.dialog.querySelector('.marker-card-related button'));
  shown.show(fossil);
  expect(jump?.hidden).toBe(true);
  shown.dialog.remove();
});

it('keeps expanded evidence through a related question and offers a way out during loading', () => {
  const shown = createMarkerCard();
  document.body.append(shown.dialog);
  const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
  const run = vi.fn();
  shown.show({
    ...card,
    fossilAge: '17 Ma',
    related: [
      { label: 'Which grasses?', explain: 'Earlier plants', evidenceLayer: 'grasslands', run },
    ],
  });
  shown.dialog.querySelector<HTMLButtonElement>('.fossil-actions button')?.click();
  shown.dialog.querySelector<HTMLButtonElement>('.marker-card-related button')?.click();
  expect(run).toHaveBeenCalledOnce();
  expect(shown.dialog.open).toBe(true);
  expect(shown.dialog.querySelector('[role="status"]')?.textContent).toContain('Loading evidence');
  expect(shown.dialog.querySelector('.marker-card-body')?.textContent).toContain('Earlier plants');
  shown.dialog.querySelector<HTMLButtonElement>('.marker-card-action')?.click();
  expect(back).toHaveBeenCalledOnce();
  back.mockRestore();
  shown.show({ ...card, title: 'Plants', fossilAge: '23.5 Ma' });
  expect(shown.dialog.classList.contains('is-expanded')).toBe(true);
  expect(shown.dialog.querySelector('[role="status"]')).toBeNull();
  expect(document.activeElement).toBe(shown.dialog.querySelector('h2'));
  shown.dialog.remove();
});

it('Given a button within a card, When it shows another card, Then focus goes to its title, not the page (#2209)', () => {
  const shown = createMarkerCard();
  document.body.append(shown.dialog);
  const go = document.createElement('button');
  shown.show({ ...card, guide: [go] });
  go.focus();
  shown.show({ ...card, title: 'A place' });
  expect(document.activeElement).toBe(shown.dialog.querySelector('h2'));
  shown.dialog.remove();
});
