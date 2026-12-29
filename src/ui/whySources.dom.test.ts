// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as content from '../sources/content';
import { SOURCES } from '../sources/registry';
import { datasetLinks, pages } from './whyContent';
import { createWhySheet, type HereView } from './whySheet';
import { copyFrom, sourceItem, sourceLink } from './whySources';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('a source as the why panel shows it (#220)', () => {
  it('Given a source, Then its link opens beside the site, named as the registry names it', () => {
    const link = sourceLink(SOURCES.archaeoglobe);
    expect(link.href).toBe('https://doi.org/10.1126/science.aax1192');
    expect(link.target).toBe('_blank');
    expect(link.rel).toBe('noopener noreferrer');
    expect(link.textContent).toBe(SOURCES.archaeoglobe.name);
  });

  it('Given a source with a DOI, Then its item gives the full reference, its licence and its BibTeX', () => {
    const item = sourceItem(content, 'archaeoglobe');
    expect(item.dataset['kind']).toBe(SOURCES.archaeoglobe.kind);
    expect(item.querySelector('.why-cite')?.textContent).toBe(content.CITATIONS.archaeoglobe);
    expect(item.querySelector('.why-licence')?.textContent).toBe('CC0 1.0');
    expect(item.querySelector('.why-licence.is-nc')).toBeNull();
    expect(item.querySelector<HTMLAnchorElement>('a[aria-label^="BibTeX"]')?.href).toBe(
      'https://api.crossref.org/works/10.1126/science.aax1192/transform/application/x-bibtex',
    );
  });

  it('Given non-commercial terms, Then the licence is flagged', () => {
    const item = sourceItem(content, 'gvp');
    expect(item.querySelector('.why-licence.is-nc')).not.toBeNull();
  });

  it('Given Copy reference, Then the citation goes on the clipboard and the button says so', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const item = sourceItem(content, 'archaeoglobe');
    const copy = item.querySelector<HTMLButtonElement>('button.why-cite-action');
    copy?.click();
    expect(writeText).toHaveBeenCalledWith(content.citation('archaeoglobe'));
    await vi.waitFor(() => {
      expect(copy?.textContent).toBe('Copied');
    });
    vi.advanceTimersByTime(1600);
    expect(copy?.textContent).toBe('Copy reference');
  });

  it('Given the clipboard refuses, Then the button says it could not copy', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('no')) } });
    const button = document.createElement('button');
    button.textContent = 'Copy';
    copyFrom(button, 'text');
    await vi.waitFor(() => {
      expect(button.textContent).toBe('Could not copy');
    });
  });
});

describe('links from Sources to the catalogue', () => {
  it('offers the whole catalogue even when there is no related dataset', () => {
    expect(datasetLinks([])).toEqual([]);
    expect(pages().querySelector('a[href="./data/"]')?.textContent).toBe('Data catalogue');
  });

  it('keeps a long list folded so the evidence stays in reach', () => {
    const [list] = datasetLinks(['pbdb']);
    expect(list?.matches('details:not([open])')).toBe(true);
    expect(list?.querySelectorAll('a').length).toBeGreaterThan(3);
  });

  it('links a source to its named dataset once', () => {
    const [section] = datasetLinks(['archaeoglobe', 'archaeoglobe']);
    const links = section?.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links?.[0]?.getAttribute('href')).toBe('./data/#ways-of-life');
    expect(links?.[0]?.textContent).toContain('How people lived');
  });
});

it('offers the next question only at a pin and keeps a new answer reachable', () => {
  let view: HereView | null = null;
  const sheet = createWhySheet(vi.fn(), () => view);
  document.body.append(sheet.dialog);
  sheet.show('here');
  expect(sheet.dialog.textContent).toContain('Tap the globe');
  expect(sheet.dialog.querySelector('.why-related')).toBeNull();
  view = {
    place: '38.0°N 23.7°E',
    facts: [],
    related: [
      {
        label: 'What rock lies here?',
        explain: 'Keep date',
        run() {
          view = {
            place: '38.0°N 23.7°E',
            facts: [{ title: 'Rocks', text: 'Limestone', why: 'rocks' }],
            related: [],
          };
          sheet.show('here', 'loaded');
        },
      },
    ],
  };
  sheet.show('here', 'pinned');
  const question = sheet.dialog.querySelector<HTMLButtonElement>('.why-related');
  expect(question?.textContent).toContain('Keep date');
  question?.focus();
  question?.click();
  expect(sheet.dialog.textContent).toContain('Limestone');
  expect(document.activeElement).toBe(sheet.dialog.querySelector('h2'));
  sheet.show(null);
  sheet.dialog.remove();
});
