// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import { citedIds, plainText } from '../../sources/cite';
import { DISPUTES } from './disputes';
import { DINOSAUR_FINDS } from './finds';
import { createDinosaurFigure } from './figure';
import { LINEAGES } from './lineage';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createDinosaurFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="dinosaur-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“The dinosaur tree”, the dinosaurs’ figure (#1767)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 230, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('The dinosaur tree');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the lineages by their colours, an argued find, an argued row, Ornithoscelida’s tree, the rains and the impact', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="dinosaur-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...LINEAGES.map((lineage) => lineage.name),
      'Place or claim argued',
      'Row argued',
      'Ornithoscelida’s tree, the 2017 alternative',
      'Carnian Pluvial Episode, 234–232 Ma',
      'The impact, 66 Ma',
    ]);
    expect(slot.querySelector('.finds-key .dinosaur-dot.is-lineage-theropods')).not.toBeNull();
  });

  it('gives every find a dot, a button that opens its card, coloured by its lineage', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 230, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      DINOSAUR_FINDS.map((find) => find.id).sort(),
    );
    const nyasasaurus = dots.find((dot) => dot.dataset['find'] === 'nyasasaurus');
    expect(nyasasaurus?.classList.contains('is-lineage-early')).toBe(true);
    expect(nyasasaurus?.classList.contains('is-disputed')).toBe(true);
    nyasasaurus?.click();
    expect(pick).toHaveBeenCalledWith('nyasasaurus');
    const drawing = slot.querySelector('svg[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toContain('Ornithoscelida, proposed in 2017');
    expect(drawing?.getAttribute('aria-label')).toContain('Sauropodomorphs: the long necks: ');
  });

  it('draws Ornithoscelida as a dashed second parent, its row muted, and dashes the argued rows', () => {
    const { slot } = made();
    const names = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(names[0]).toBe('The bird line’s archosaurs');
    expect(names).toHaveLength(ROWS.length);
    expect(
      [...slot.querySelectorAll('[data-alt-parent]')].map((path) =>
        path.getAttribute('data-alt-parent'),
      ),
    ).toEqual(['ornithoscelida']);
    expect(
      [...slot.querySelectorAll('.finds-branch.is-alternative')].map((text) => text.textContent),
    ).toEqual(['Ornithoscelida, proposed in 2017']);
    expect(
      [...slot.querySelectorAll('.finds-outline [data-argued]')].map((path) =>
        path.getAttribute('data-argued'),
      ),
    ).toEqual(['silesaurids', 'early-dinosaurs', 'ornithoscelida', 'herrerasaurids']);
    expect(slot.querySelector('[data-note="pluvial"]')).not.toBeNull();
    expect(slot.querySelector('[data-note="k-pg"]')).not.toBeNull();
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 230, ages: AGES });
    const at230 = cursor()?.getAttribute('x1');
    figure.update({ ma: 70, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(at230));
    expect(cursor()?.getAttribute('display')).toBeNull();
  });

  it('says what each lineage is and what each branch holds, names leading, papers linked', () => {
    const { slot } = made();
    for (const [testId, items] of [
      ['dinosaur-lineages', LINEAGES.map((each) => ({ name: each.name, claim: each.defined }))],
      ['dinosaur-rows', ROWS.map((row) => ({ name: row.name, claim: row.about }))],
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
    const shown = [...slot.querySelectorAll('[data-testid="dinosaur-shown"] li')];
    expect(shown).toHaveLength(SHOWN.length);
  });

  it('folds the fourteen disputes, then what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
  });
});
