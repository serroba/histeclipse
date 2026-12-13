// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import { citedIds, plainText } from '../../sources/cite';
import { SEA_FINDS } from './finds';
import { createSeaFigure } from './figure';
import { DISPUTES, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createSeaFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="sea-return-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“Returns to the sea”, Back to the water’s figure (#1753)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 47.5, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('Returns to the sea');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the stages by their colours, the tick where a row went back, and an argued row', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="sea-return-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...STAGES.map((stage) => stage.name),
      'Went back, by its oldest find here',
      'Row argued',
    ]);
    expect(slot.querySelector('.finds-key .sea-return-dot.is-stage-born-at-sea')).not.toBeNull();
  });

  it('gives every find a dot, a button that opens its card, coloured by its stage', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 47.5, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      SEA_FINDS.map((find) => find.id).sort(),
    );
    const maiacetus = dots.find((dot) => dot.dataset['find'] === 'maiacetus');
    expect(maiacetus?.classList.contains('is-stage-both')).toBe(true);
    maiacetus?.click();
    expect(pick).toHaveBeenCalledWith('maiacetus');
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('When each went back');
    expect(drawing?.getAttribute('aria-label')).toContain(
      'Ichthyosaurs and their early kin, 249.9',
    );
  });

  it('draws each return off the land animals, a tick where it went back, the argued ones dashed', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names[0]).toBe('Four-limbed animals on land');
    expect(names).toHaveLength(ROWS.length);
    expect(slot.querySelectorAll('[data-returned]')).toHaveLength(ROWS.length - 1);
    expect(slot.querySelectorAll('.finds-outline .finds-bracket.is-argued')).toHaveLength(2);
    expect(
      slot.querySelector('.finds-bracket.is-argued[data-argued="desmostylians"]'),
    ).not.toBeNull();
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 200, ages: AGES });
    const at200 = cursor()?.getAttribute('x1');
    figure.update({ ma: 40, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at200));
    expect(cursor()?.getAttribute('display')).toBeNull();
  });

  it('says what each stage is and what each return holds, names leading, papers linked', () => {
    const { slot } = made();
    for (const [testId, items] of [
      ['sea-return-stages', STAGES.map((stage) => ({ name: stage.name, claim: stage.defined }))],
      ['sea-return-rows', ROWS.map((row) => ({ name: row.name, claim: row.about }))],
    ] as const) {
      const listed = [...slot.querySelectorAll(`[data-testid="${testId}"] li`)];
      expect(listed).toHaveLength(items.length);
      listed.forEach((item, index) => {
        const said = items[index];
        expect(item.querySelector('strong')?.textContent).toBe(said?.name);
        expect(item.textContent).toContain(plainText(said?.claim.text ?? ''));
        expect(item.querySelectorAll('a')).toHaveLength(
          (said?.claim.sources.length ?? -1) + citedIds(said?.claim.text ?? '').length,
        );
      });
    }
    const shown = [...slot.querySelectorAll('[data-testid="sea-return-shown"] li')];
    expect(shown).toHaveLength(SHOWN.length);
  });

  it('folds the disputes, both ways, then what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    expect(slot.querySelector('details[data-note="kraken"] summary')?.textContent).toBe(
      'The “Kraken”: an idea in an abstract, not a paper',
    );
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
  });
});
