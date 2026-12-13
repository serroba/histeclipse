// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import { citedIds, plainText } from '../../sources/cite';
import { TETRAPOD_FINDS } from './finds';
import { createTetrapodFigure } from './figure';
import { DISPUTES, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createTetrapodFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="tetrapod-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“From fins to limbs”, the four-limbed animals’ figure (#1728)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 381, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('From fins to limbs');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the limbs’ stages by their colours, and the dashed bracket of an argued row', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="tetrapod-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      'Lobe fin',
      'Fin with wrist-like bones',
      'Limb with many digits',
      'Limb with five or fewer digits',
      'Limb, digits unknown',
      'No limbs in the find or paper read',
      'Limbs lost',
      'Tracks only',
      'Row argued',
    ]);
    expect(slot.querySelector('.finds-key .tetrapod-dot.is-stage-tracks')).not.toBeNull();
  });

  it('gives every find a dot, a button that opens its card, coloured by its limbs', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 381, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      TETRAPOD_FINDS.map((find) => find.id).sort(),
    );
    const tiktaalik = dots.find((dot) => dot.dataset['find'] === 'tiktaalik');
    expect(tiktaalik?.classList.contains('is-stage-wrist-fin')).toBe(true);
    expect(tiktaalik?.getAttribute('aria-label')).toBe(
      'Tiktaalik, 380.6 million years ago: details',
    );
    tiktaalik?.click();
    expect(pick).toHaveBeenCalledWith('tiktaalik');
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('Elpistostegalians: ');
    expect(drawing?.getAttribute('aria-label')).toContain('Hylonomus, an early egg-layer, 317.6');
  });

  it('nests the rows, the argued ones dashed, and notes the tree coarse', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names[0]).toBe('Lobe-finned fishes');
    expect(names.at(-1)).toBe('Placed on no branch');
    expect(slot.querySelectorAll('.finds-outline .finds-bracket.is-argued')).toHaveLength(4);
    expect(
      slot.querySelector('.finds-bracket.is-argued[data-argued="amniote-side"]'),
    ).not.toBeNull();
    expect(slot.querySelector('.finds-tree-note')?.textContent).toContain('A coarse tree');
  });

  it('moves the cursor with the moment, and hides it past the axis', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 400, ages: AGES });
    const at400 = cursor()?.getAttribute('x1');
    figure.update({ ma: 320, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at400));
    expect(cursor()?.getAttribute('display')).toBeNull();
    figure.update({ ma: 250, ages: AGES });
    expect(cursor()?.getAttribute('display')).toBe('none');
  });

  it('says what each limb stage is and what each row holds, names leading, papers linked', () => {
    const { slot } = made();
    for (const [testId, items] of [
      ['tetrapod-stages', STAGES.map((stage) => ({ name: stage.name, claim: stage.defined }))],
      ['tetrapod-rows', ROWS.map((row) => ({ name: row.name, claim: row.about }))],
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
    const shown = [...slot.querySelectorAll('[data-testid="tetrapod-shown"] li')];
    expect(shown).toHaveLength(SHOWN.length);
  });

  it('folds the disputes, both ways, then what could not be read, last, with no papers of its own', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    expect(slot.querySelector('details[data-note="zachelmie"] summary')?.textContent).toBe(
      'Tracks before bones: the Zachełmie tracks',
    );
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    expect(unread?.querySelector('.finds-cites')).toBeNull();
    for (const link of unread?.querySelectorAll('a') ?? []) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/doi\.org\//);
    }
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
  });
});
