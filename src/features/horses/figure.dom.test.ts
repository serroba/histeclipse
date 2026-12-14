// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/horses.json';
import { citedIds, plainText } from '../../sources/cite';
import { DISPUTES } from './disputes';
import { createHorseFigure } from './figure';
import { HORSE_FINDS } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createHorseFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="horse-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“The horse bush”, the horses’ figure (#1772)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 47.64, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('The horse bush');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the stages by their colours, an argued find, an argued row and another paper’s placement', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="horse-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...STAGES.map((stage) => stage.name),
      'Place, stage or claim argued',
      'Row argued',
      'Another paper’s placement',
    ]);
    expect(slot.querySelector('.finds-key .horse-dot.is-stage-3')).not.toBeNull();
  });

  it('gives every find a dot on its row, a button that opens its card, and draws the base and the grades dashed', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 11.86, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      HORSE_FINDS.map((find) => find.id).sort(),
    );
    const pliohippus = dots.find((dot) => dot.dataset['find'] === 'pliohippus-pernix-ashfall');
    expect(pliohippus?.classList.contains('is-stage-4')).toBe(true);
    expect(pliohippus?.classList.contains('is-disputed')).toBe(true);
    pliohippus?.click();
    expect(pick).toHaveBeenCalledWith('pliohippus-pernix-ashfall');
    const label = slot.querySelector('svg[role="img"]')?.getAttribute('aria-label') ?? '';
    expect(label).toContain('The horse bush through time, 60 million years ago to today');
    const rows = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(rows).toEqual(ROWS.map((row) => row.name));
    const argued = [...slot.querySelectorAll('[data-argued]')].map((path) =>
      path.getAttribute('data-argued'),
    );
    expect(argued).toEqual(
      expect.arrayContaining([
        'perissodactyls',
        'hyracotheres',
        'merychippines',
        'haringtonhippus',
      ]),
    );
    expect(
      [...slot.querySelectorAll('[data-alt-parent]')].map((path) =>
        path.getAttribute('data-alt-parent'),
      ),
    ).toEqual(['perissodactyls', 'equus']);
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 47.64, ages: AGES });
    const early = cursor()?.getAttribute('x1');
    figure.update({ ma: 3, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(early));
  });

  it('says what each stage is and what each branch holds, names leading, papers linked', () => {
    const { slot } = made();
    const listed = [...slot.querySelectorAll('[data-testid="horse-stages"] li')];
    expect(listed).toHaveLength(STAGES.length);
    listed.forEach((item, index) => {
      const stage = STAGES[index];
      expect(item.querySelector('strong')?.textContent).toBe(stage?.name);
      expect(item.textContent).toContain(plainText(stage?.defined.text ?? ''));
      expect(item.querySelectorAll('a')).toHaveLength(
        (stage?.defined.sources.length ?? -1) + citedIds(stage?.defined.text ?? '').length,
      );
    });
    expect(slot.querySelectorAll('[data-testid="horse-rows"] li')).toHaveLength(ROWS.length);
    expect(slot.querySelectorAll('[data-testid="horse-shown"] li')).toHaveLength(SHOWN.length);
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
