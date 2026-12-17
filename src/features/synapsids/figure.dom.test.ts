// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import { citedIds, plainText } from '../../sources/cite';
import { DISPUTES } from './disputes';
import { SYNAPSID_FINDS } from './finds';
import { createSynapsidFigure } from './figure';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createSynapsidFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="synapsid-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“From jaw to ear”, the road to mammals’ figure (#1759)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 200, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('From jaw to ear');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the jaw stages by their colours, an argued row, and the end-Permian’s line', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="synapsid-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...STAGES.map((stage) => stage.name),
      'Row argued',
      'End-Permian extinction, in the sea',
    ]);
    expect(slot.querySelector('.finds-key .synapsid-dot.is-stage-free')).not.toBeNull();
  });

  it('gives every find a dot, a button that opens its card, coloured by its jaw stage', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 200, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      SYNAPSID_FINDS.map((find) => find.id).sort(),
    );
    const hadrocodium = dots.find((dot) => dot.dataset['find'] === 'hadrocodium');
    expect(hadrocodium?.classList.contains('is-stage-mammal-joint')).toBe(true);
    hadrocodium?.click();
    expect(pick).toHaveBeenCalledWith('hadrocodium');
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain(
      'the varanopids (argued, perhaps reptiles)',
    );
    expect(drawing?.getAttribute('aria-label')).toContain('Hadrocodium, its ear read again, 195');
  });

  it('dashes the four argued rows, and marks the end-Permian as a note, not a find', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names[0]).toBe('Amniotes');
    expect(names).toHaveLength(ROWS.length);
    expect(slot.querySelectorAll('.finds-outline .finds-bracket.is-argued')).toHaveLength(4);
    expect(slot.querySelectorAll('[data-note="end-permian"] path')).toHaveLength(1);
    expect(slot.querySelector('.synapsid-extinction-label')?.textContent).toBe('End-Permian');
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 300, ages: AGES });
    const at300 = cursor()?.getAttribute('x1');
    figure.update({ ma: 150, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at300));
    expect(cursor()?.getAttribute('display')).toBeNull();
  });

  it('says what each stage is and what each branch holds, names leading, papers linked', () => {
    const { slot } = made();
    for (const [testId, items] of [
      ['synapsid-stages', STAGES.map((stage) => ({ name: stage.name, claim: stage.defined }))],
      ['synapsid-rows', ROWS.map((row) => ({ name: row.name, claim: row.about }))],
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
    const shown = [...slot.querySelectorAll('[data-testid="synapsid-shown"] li')];
    expect(shown).toHaveLength(SHOWN.length);
  });

  it('folds the twelve disputes, both ways, then what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    expect(DISPUTES).toHaveLength(12);
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
  });
});
