import { describe, expect, it } from 'vitest';

import { FIND_FIGURES, figureContent, withFigureLinks, type FindFigures } from './findFigures';

const files: FindFigures = {
  ...FIND_FIGURES,
  files: {
    'Sinosauropteryx GMV 2124.jpg': {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/S.jpg/640px-S.jpg',
      width: 640,
      height: 480,
      artist: 'A. Photographer',
      licence: 'CC BY-SA 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      filePage: 'https://commons.wikimedia.org/wiki/File:Sinosauropteryx_GMV_2124.jpg',
    },
    'Long credit.jpg': {
      src: 'https://upload.wikimedia.org/wikipedia/commons/x.jpg',
      width: 10,
      height: 10,
      artist: `${'A credit that runs on and on, '.repeat(4)}to its end`,
      licence: 'CC0',
      licenceUrl: null,
      filePage: 'https://commons.wikimedia.org/wiki/File:Long_credit.jpg',
    },
  },
};

describe('the picture on a find’s card (#1685)', () => {
  it('shows a Commons file with its author and licence, and links its page', () => {
    const shown = figureContent(
      { commons: 'Sinosauropteryx GMV 2124.jpg', shows: 'The holotype slab, its filaments dark' },
      '/',
      files,
    );
    expect(shown.image).toEqual({
      page: 'https://commons.wikimedia.org/wiki/File:Sinosauropteryx_GMV_2124.jpg',
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/S.jpg/640px-S.jpg',
      alt: 'The holotype slab, its filaments dark',
      credit: 'A. Photographer, CC BY-SA 4.0, via Wikimedia Commons',
    });
    expect(shown.links).toEqual([
      {
        label: 'The picture on Wikimedia Commons',
        href: 'https://commons.wikimedia.org/wiki/File:Sinosauropteryx_GMV_2124.jpg',
      },
    ]);
  });

  it('cuts a credit that runs to a paragraph', () => {
    const shown = figureContent({ commons: 'Long credit.jpg', shows: 'x' }, '/', files);
    expect(shown.image?.credit).toMatch(
      /^A credit that runs on.{40,}[a-z]…, CC0, via Wikimedia Commons$/,
    );
  });

  it('shows nothing for a Commons file the pipeline left out, or no figure', () => {
    expect(figureContent({ commons: 'Not free.jpg', shows: 'x' }, '/', files)).toEqual({
      links: [],
    });
    expect(figureContent(undefined, '/', files)).toEqual({ links: [] });
  });

  it('shows an open paper’s figure, cropped on the site, credited to the paper', () => {
    const shown = figureContent(
      {
        paper: 'rauhut2012',
        figure: 'Fig. 1',
        crop: 'feathers/sciurumimus.webp',
        licence: 'CC BY 4.0',
        shows: 'The skeleton on its slab',
      },
      '/histeclipse/',
      files,
    );
    expect(shown.image?.src).toBe('/histeclipse/pictures/finds/feathers/sciurumimus.webp');
    expect(shown.image?.credit).toMatch(/^Fig\. 1, .+, CC BY 4\.0; cropped$/);
    expect(shown.links[0]?.label).toMatch(/^Fig\. 1 in /);
    expect(shown.links[0]?.href).toMatch(/^https:\/\//);
  });

  it('links the figure in a paper that is not free to show, and shows none', () => {
    const shown = figureContent({ paper: 'rauhut2012', figure: 'Fig. 2' }, '/', files);
    expect(shown.image).toBeUndefined();
    expect(shown.links).toHaveLength(1);
    expect(shown.links[0]?.label).toMatch(/^Fig\. 2 in /);
  });
});

describe('a find card’s links with its figure’s (#1686)', () => {
  it('puts the figure’s first and gives each address once', () => {
    const paper = { label: 'Fig. 1a in Smith et al. 2020', href: 'https://doi.org/10.1/x' };
    expect(
      withFigureLinks(
        [paper],
        [
          { label: 'Smith et al. 2020', href: 'https://doi.org/10.1/x' },
          { label: 'Jones 2019', href: 'https://doi.org/10.1/y' },
        ],
      ),
    ).toEqual([paper, { label: 'Jones 2019', href: 'https://doi.org/10.1/y' }]);
  });
});
