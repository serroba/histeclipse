// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/feathers.json';
import { citedIds, plainText } from '../../sources/cite';
import { FEATHER_FINDS, ORIGINS } from './finds';
import { createFeatherFigure } from './figure';
import { STORY_NOTES } from './notes';
import { linksIn } from '../../test/links';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const birds = vi.fn();
  const figure = createFeatherFigure(slot, pick, birds);
  const cursor = (): Element | null => slot.querySelector('[data-testid="feather-cursor"]');
  return { slot, pick, birds, figure, cursor };
}

describe('“How feathers evolved”, the feathered animals’ figure (#1575)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 124, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('How feathers evolved');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the five stages, drawn, and the marks for faint, indirect and argued evidence', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="feather-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      'Filaments (stage I)',
      'Tuft (stage II)',
      'Branched (stage III)',
      'Closed vanes (stage IV)',
      'Asymmetric vanes (stage V)',
      'Feathers, too faint to type',
      'Feathers, stage not assigned',
      'Indirect evidence',
      'Argued to be feathers',
    ]);
    // Drawn in the marks' colours: the key explains the globe.
    expect(slot.querySelectorAll('.finds-key svg.feather-ink')).toHaveLength(5);
    expect(slot.querySelector('.finds-key .feather-dot.is-stage-argued')).not.toBeNull();
    const caption = slot.querySelector('.finds-key-caption');
    expect(caption?.textContent).toContain('Prum’s stages of feather growth');
    expect(linksIn(caption)).toEqual([
      {
        label: 'Prum 1999',
        href: 'https://doi.org/10.1002/(SICI)1097-010X(19991215)285:4%3C291::AID-JEZ1%3E3.0.CO;2-9',
      },
      { label: 'Prum & Brush 2002', href: 'https://doi.org/10.1086/341993' },
    ]);
  });

  it('gives every find a dot, a button that opens its card, coloured by its stage', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 124, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      FEATHER_FINDS.map((find) => find.id).sort(),
    );
    const confuciusornis = dots.find((dot) => dot.dataset['find'] === 'confuciusornis');
    expect(confuciusornis?.classList.contains('is-stage-V')).toBe(true);
    expect(confuciusornis?.getAttribute('aria-label')).toBe(
      'Confuciusornis sanctus, 124 million years ago: details',
    );
    confuciusornis?.click();
    expect(pick).toHaveBeenCalledWith('confuciusornis');
    // Between the dots: nothing to open.
    slot.querySelector<HTMLElement>('.finds-tree-dots')?.click();
    expect(pick).toHaveBeenCalledTimes(1);
    // The drawing says the same in words.
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('Avialans: ');
    expect(drawing?.getAttribute('aria-label')).toContain('Confuciusornis sanctus, 124');
  });

  it('moves the cursor with the moment, and hides it past the axis', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 160, ages: AGES });
    const at160 = cursor()?.getAttribute('x1');
    figure.update({ ma: 124, ages: AGES });
    const at124 = cursor()?.getAttribute('x1');
    expect(Number(at124)).toBeGreaterThan(Number(at160));
    expect(cursor()?.getAttribute('display')).toBeNull();
    figure.update({ ma: 300, ages: AGES });
    expect(cursor()?.getAttribute('display')).toBe('none');
  });

  it('shows where feathers began both ways, drawn alike, and says each with its papers', () => {
    const { slot } = made();
    const one = slot.querySelectorAll('[data-origin="one"]');
    const several = slot.querySelectorAll('[data-origin="several"]');
    expect(one).toHaveLength(1);
    expect(one[0]?.getAttribute('data-rows')).toBe('pterosaurs ornithischians theropods');
    expect([...several].map((band) => band.getAttribute('data-rows'))).toEqual([
      'pterosaurs',
      'ornithischians',
      'theropods',
    ]);
    const labels = [...slot.querySelectorAll('.feather-origin-label')].map((t) => t.textContent);
    expect(labels).toEqual(['One origin, ~250–245 Ma?', 'Separate origins, 212–190 Ma?']);
    const claims = [...slot.querySelectorAll('[data-testid="feather-origins"] li')];
    expect(claims).toHaveLength(ORIGINS.length);
    claims.forEach((claim, index) => {
      const said = ORIGINS[index]?.text ?? '';
      expect(claim.textContent).toContain(plainText(said));
      expect(claim.querySelectorAll('a')).toHaveLength(
        (ORIGINS[index]?.sources.length ?? -1) + citedIds(said).length,
      );
    });
  });

  it('folds each of the story’s notes, its papers linked, the unread note with none of its own', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')];
    expect(notes.map((note) => note.querySelector('summary')?.textContent)).toEqual(
      STORY_NOTES.map((note) => note.title),
    );
    const colour = slot.querySelector('details[data-note="colour"]');
    expect(linksIn(colour)).toContainEqual({
      label: 'Lindgren et al. 2015',
      href: 'https://doi.org/10.1098/rspb.2015.0614',
    });
    for (const link of slot.querySelectorAll('.finds-notes a')) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\//);
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
    const unread = slot.querySelector('details[data-note="unread"]');
    // It has no papers of its own: only the studies it names link, each to its DOI (#1625).
    expect(unread?.querySelector('.finds-cites')).toBeNull();
    expect(unread?.querySelectorAll('a').length).toBeGreaterThan(0);
    for (const link of unread?.querySelectorAll('a') ?? []) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/doi\.org\//);
    }
    expect(unread?.textContent).toContain('Velociraptor’s quill knobs');
  });

  it('draws the tree’s branches with their names, for keyboard and reader alike', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names).toContain('Other paravians');
    expect(slot.querySelector('.finds-tree-note')?.textContent).toBe(
      'A simplified tree: branches as the finds’ papers place them.',
    );
    expect(slot.querySelector('.finds-figure-body')?.getAttribute('tabindex')).toBe('0');
  });

  it('ends handing over to today’s birds, a button that opens their lineage’s story', () => {
    const { slot, birds } = made();
    const line = slot.querySelector('.feather-handover');
    expect(line?.textContent).toBe('The story goes on in today’s birds: follow their lineage');
    // The last thing in the figure, after the notes.
    expect(line?.parentElement?.lastElementChild).toBe(line);
    slot.querySelector<HTMLButtonElement>('[data-testid="feather-birds"]')?.click();
    expect(birds).toHaveBeenCalledOnce();
  });
});
