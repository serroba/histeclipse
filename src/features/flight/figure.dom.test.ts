// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/flight.json';
import { citedIds, plainText } from '../../sources/cite';
import { DISPUTES } from './disputes';
import { FLIGHT_FINDS } from './finds';
import { createFlightFigure } from './figure';
import { BAT_TEETH, OPEN_QUESTION, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createFlightFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="flight-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“Four wings”, Flight, four times’ figure (#1763)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 150, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('Four wings');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the wings by their colours, the first age’s tick, and a dashed row', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="flight-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...STAGES.map((stage) => stage.name),
      'First in the rocks',
      'Glider, dead end or argued: no powered flight',
    ]);
    expect(slot.querySelector('.finds-key .flight-dot.is-stage-hand')).not.toBeNull();
  });

  it('gives every find a dot, a button that opens its card, coloured by its wing', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 150, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      FLIGHT_FINDS.map((find) => find.id).sort(),
    );
    const yi = dots.find((dot) => dot.dataset['find'] === 'yi-qi');
    expect(yi?.classList.contains('is-stage-rod')).toBe(true);
    yi?.click();
    expect(pick).toHaveBeenCalledWith('yi-qi');
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('Rhyniognatha (argued, not a flier');
    expect(drawing?.getAttribute('aria-label')).toContain('Winged insects, 325; ');
  });

  it('ticks each dated row at its first age, and dashes the gliders, the dead end and Rhyniognatha', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names[0]).toBe('Animals');
    expect(names).toHaveLength(ROWS.length);
    expect(slot.querySelectorAll('.finds-outline .finds-bracket.is-argued')).toHaveLength(6);
    expect(slot.querySelectorAll('[data-first]')).toHaveLength(
      ROWS.filter((row) => row.firstMa !== undefined).length,
    );
    expect(slot.querySelector('[data-first="sharovipteryx"]')).toBeNull();
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 300, ages: AGES });
    const at300 = cursor()?.getAttribute('x1');
    figure.update({ ma: 50, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at300));
    expect(cursor()?.getAttribute('display')).toBeNull();
  });

  it('says what each wing is made of and what each row holds, names leading, papers linked', () => {
    const { slot } = made();
    for (const [testId, items] of [
      ['flight-wings', STAGES.map((stage) => ({ name: stage.name, claim: stage.defined }))],
      ['flight-rows', ROWS.map((row) => ({ name: row.name, claim: row.about }))],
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
    const shown = [...slot.querySelectorAll('[data-testid="flight-shown"] li')];
    expect(shown).toHaveLength(SHOWN.length);
  });

  it('folds the twelve disputes, then the open question, the oldest teeth and what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([
      ...DISPUTES.map((dispute) => dispute.id),
      'open-question',
      'bat-teeth',
      'unread',
    ]);
    const open = slot.querySelector('details[data-note="open-question"]');
    expect(open?.textContent).toContain(plainText(OPEN_QUESTION[0]?.text ?? ''));
    expect(slot.querySelector('details[data-note="bat-teeth"]')?.textContent).toContain(
      plainText(BAT_TEETH.text),
    );
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
  });
});
