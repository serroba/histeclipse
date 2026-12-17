// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import { citedIds, plainText } from '../../sources/cite';
import { DISPUTES } from './disputes';
import { ANIMAL_FINDS } from './finds';
import { createAnimalFigure } from './figure';
import { EXTINCTION_PULSES } from './figureDrawing';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createAnimalFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="first-animal-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“The early animal tree”, First animals’ figure (#1757)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 558, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('The early animal tree');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the body plans by their colours, an argued row, and the extinction’s lines', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="first-animal-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...STAGES.map((stage) => stage.name),
      'Row argued',
      'End-Ediacaran extinction, a drop in diversity',
    ]);
    expect(slot.querySelector('.finds-key .first-animal-dot.is-stage-today')).not.toBeNull();
  });

  it('gives every find a dot, a button that opens its card, coloured by its body plan', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 558, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      ANIMAL_FINDS.map((find) => find.id).sort(),
    );
    const charnia = dots.find((dot) => dot.dataset['find'] === 'charnia-masoni');
    expect(charnia?.classList.contains('is-stage-fixed')).toBe(true);
    charnia?.click();
    expect(pick).toHaveBeenCalledWith('charnia-masoni');
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('comb jellies and sponges side by side');
    expect(drawing?.getAttribute('aria-label')).toContain('The Weng’an embryo-like fossils, 609');
  });

  it('dashes the base, the stem eumetazoans, and marks the extinction as a note, not a find', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names[0]).toBe('Animals');
    expect(names).toHaveLength(ROWS.length);
    expect(slot.querySelectorAll('.finds-outline .finds-bracket.is-argued')).toHaveLength(3);
    const pulses = [...slot.querySelectorAll('[data-pulse]')].map((line) =>
      Number(line.getAttribute('data-pulse')),
    );
    expect(pulses).toEqual(EXTINCTION_PULSES);
    expect(slot.querySelector('.first-animal-extinction-label')?.textContent).toBe(
      'End-Ediacaran extinction',
    );
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 600, ages: AGES });
    const at600 = cursor()?.getAttribute('x1');
    figure.update({ ma: 520, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at600));
    expect(cursor()?.getAttribute('display')).toBeNull();
  });

  it('says what each body plan is and what each branch holds, names leading, papers linked', () => {
    const { slot } = made();
    for (const [testId, items] of [
      ['first-animal-stages', STAGES.map((stage) => ({ name: stage.name, claim: stage.defined }))],
      ['first-animal-rows', ROWS.map((row) => ({ name: row.name, claim: row.about }))],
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
    const shown = [...slot.querySelectorAll('[data-testid="first-animal-shown"] li')];
    expect(shown).toHaveLength(SHOWN.length);
  });

  it('folds the eleven disputes, both ways, then what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    expect(DISPUTES).toHaveLength(11);
    for (const dispute of DISPUTES) expect(dispute.claims.length, dispute.id).toBeGreaterThan(1);
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
  });
});
