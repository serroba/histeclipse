// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import { citedIds, plainText } from '../../sources/cite';
import { DISPUTES } from './disputes';
import { EVIDENCE } from './evidence';
import { createGrassFigure } from './figure';
import { GRASS_FINDS } from './finds';
import { SHOWN, UNREAD } from './notes';
import { REGIONS } from './regions';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createGrassFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="grass-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“Where the grass spread”, the grasslands’ figure (#1781)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 23.5, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('Where the grass spread');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the six kinds of evidence by their colours, and an argued reading', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="grass-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...EVIDENCE.map((kind) => kind.name),
      'Reading argued',
    ]);
    expect(slot.querySelector('.finds-key .grass-dot.is-evidence-soils')).not.toBeNull();
  });

  it('gives every find a dot on its region’s row, a button that opens its card, the argued ones dashed', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 7, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      GRASS_FINDS.map((find) => find.id).sort(),
    );
    const vaca = dots.find((dot) => dot.dataset['find'] === 'canadon-vaca-eocene-savanna');
    expect(vaca?.classList.contains('is-evidence-soils')).toBe(true);
    expect(vaca?.classList.contains('is-disputed')).toBe(true);
    vaca?.click();
    expect(pick).toHaveBeenCalledWith('canadon-vaca-eocene-savanna');
    const label = slot.querySelector('svg[role="img"]')?.getAttribute('aria-label') ?? '';
    expect(label).toContain('Where the grass spread, 120 million years ago to today');
    const rows = [...slot.querySelectorAll('.finds-branch')].map((text) => text.textContent);
    expect(rows).toEqual(REGIONS.map((region) => region.name));
  });

  it('moves the cursor with the moment', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 66, ages: AGES });
    const early = cursor()?.getAttribute('x1');
    figure.update({ ma: 3, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(Number(early));
  });

  it('says what each kind of evidence can and cannot tell, names leading, papers linked', () => {
    const { slot } = made();
    const listed = [...slot.querySelectorAll('[data-testid="grass-evidence"] li')];
    expect(listed).toHaveLength(EVIDENCE.length);
    listed.forEach((item, index) => {
      const kind = EVIDENCE[index];
      expect(item.querySelector('strong')?.textContent).toBe(kind?.name);
      expect(item.textContent).toContain(plainText(kind?.defined.text ?? ''));
      expect(item.querySelectorAll('a')).toHaveLength(
        (kind?.defined.sources.length ?? -1) + citedIds(kind?.defined.text ?? '').length,
      );
    });
    expect(slot.querySelectorAll('[data-testid="grass-shown"] li')).toHaveLength(SHOWN.length);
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
