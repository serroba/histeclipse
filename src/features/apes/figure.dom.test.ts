// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/apes.json';
import { citedIds, plainText } from '../../sources/cite';
import { DISPUTES } from './disputes';
import { createApeFigure } from './figure';
import { APE_FINDS } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { WALKS } from './walks';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createApeFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="ape-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“How they walked”, the apes’ figure (#1786)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 3.66, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('How they walked');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the three walks by their colours, the argued one dashed, and an argued branch', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="ape-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...WALKS.map((walk) => walk.name),
      'Branch argued',
    ]);
    expect(slot.querySelector('.finds-key .ape-dot.is-walk-argued.is-disputed')).not.toBeNull();
  });

  it('gives every find a dot on its branch’s row, a button that opens its card, the argued ones dashed', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 3, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      APE_FINDS.map((find) => find.id).sort(),
    );
    const orrorin = dots.find((dot) => dot.dataset['find'] === 'orrorin-bar-1002');
    expect(orrorin?.classList.contains('is-disputed')).toBe(true);
    orrorin?.click();
    expect(pick).toHaveBeenCalledWith('orrorin-bar-1002');
    const label = slot.querySelector('svg[role="img"]')?.getAttribute('aria-label') ?? '';
    expect(label).toContain('13 million years ago to today');
    const rows = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(rows).toEqual(ROWS.map((row) => row.name));
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 7, ages: AGES });
    const early = cursor()?.getAttribute('x1');
    figure.update({ ma: 2, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(early));
  });

  it('says what each walk means and what bones and tracks can tell, names leading, papers linked', () => {
    const { slot } = made();
    const listed = [...slot.querySelectorAll('[data-testid="ape-walks"] li')];
    expect(listed).toHaveLength(WALKS.length);
    listed.forEach((item, index) => {
      const walk = WALKS[index];
      expect(item.querySelector('strong')?.textContent).toBe(walk?.name);
      expect(item.textContent).toContain(plainText(walk?.defined.text ?? ''));
      expect(item.querySelectorAll('a')).toHaveLength(
        (walk?.defined.sources.length ?? -1) + citedIds(walk?.defined.text ?? '').length,
      );
    });
    expect(slot.querySelectorAll('[data-testid="ape-shown"] li')).toHaveLength(SHOWN.length);
    expect(slot.querySelectorAll('[data-testid="ape-rows"] li')).toHaveLength(ROWS.length);
  });

  it('folds the disputes, then what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
  });
});
