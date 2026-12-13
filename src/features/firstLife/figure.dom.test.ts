// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/first-life.json';
import { citedIds, plainText } from '../../sources/cite';
import { CYANOBACTERIA_CLOCKS, EARTH_MARKS, IMPACT_READINGS, LUCA_CLOCKS } from './context';
import { DISPUTES } from './disputes';
import { EVIDENCE } from './evidence';
import { LIFE_FINDS } from './finds';
import { createLifeFigure } from './figure';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

function made() {
  const slot = document.createElement('div');
  const pick = vi.fn();
  const figure = createLifeFigure(slot, pick);
  const cursor = (): Element | null => slot.querySelector('[data-testid="first-life-cursor"]');
  return { slot, pick, figure, cursor };
}

describe('“Traces of first life”, First life’s figure (#1765)', () => {
  it('Given no view, Then it is hidden; Given one, Then it shows, captioned', () => {
    const { slot, figure } = made();
    expect(figure.root.hidden).toBe(true);
    figure.update({ ma: 3430, ages: AGES });
    expect(figure.root.hidden).toBe(false);
    expect(slot.querySelector('figcaption')?.textContent).toBe('Traces of first life');
    figure.update(null);
    expect(figure.root.hidden).toBe(true);
  });

  it('keys the kinds of evidence by colour, the disputed and withdrawn outlines, a clock and the band', () => {
    const { slot } = made();
    const entries = [...slot.querySelectorAll('[data-testid="first-life-key"] li')];
    expect(entries.map((entry) => entry.textContent)).toEqual([
      ...EVIDENCE.map((kind) => kind.name),
      'Disputed: its card says how',
      'Withdrawn by its own authors',
      'A molecular clock’s range, its best age ticked',
      'The Great Oxidation',
    ]);
    expect(slot.querySelector('.finds-key .first-life-dot.is-disputed')).not.toBeNull();
    expect(slot.querySelector('.finds-key .first-life-dot.is-withdrawn')).not.toBeNull();
  });

  it('gives every find a dot that opens its card, coloured by its kind, dashed where disputed', () => {
    const { slot, figure, pick } = made();
    figure.update({ ma: 3430, ages: AGES });
    const dots = [...slot.querySelectorAll<HTMLButtonElement>('button[data-find]')];
    expect(dots.map((dot) => dot.dataset['find']).sort()).toEqual(
      LIFE_FINDS.map((find) => find.id).sort(),
    );
    const apex = dots.find((dot) => dot.dataset['find'] === 'apex-chert-microfossils');
    expect(apex?.classList.contains('is-evidence-microfossils')).toBe(true);
    expect(apex?.classList.contains('is-disputed')).toBe(true);
    apex?.click();
    expect(pick).toHaveBeenCalledWith('apex-chert-microfossils');
    const label = slot.querySelector('svg[role="img"]')?.getAttribute('aria-label');
    expect(label).toContain('4,500 to 2,400 million years ago');
    expect(label).toContain('Graphite in a 4.1-billion-year-old zircon, Jack Hills, 4100');
  });

  it('draws the context, not as finds: Earth’s events, three readings, the clocks and the band', () => {
    const { slot } = made();
    expect(slot.querySelectorAll('.finds-branch')).toHaveLength(ROWS.length);
    const marks = [...slot.querySelectorAll('[data-mark]')].map((mark) =>
      mark.getAttribute('data-mark'),
    );
    expect(marks).toEqual(EARTH_MARKS.map((mark) => mark.id));
    const readings = [...slot.querySelectorAll('[data-reading]')].map((each) =>
      each.getAttribute('data-reading'),
    );
    expect(readings).toEqual(IMPACT_READINGS.map((reading) => reading.id));
    const spans = [...slot.querySelectorAll('[data-span]')].map((each) =>
      each.getAttribute('data-span'),
    );
    expect(spans).toEqual([...LUCA_CLOCKS, ...CYANOBACTERIA_CLOCKS].map((span) => span.id));
    expect(slot.querySelectorAll('[data-eon]')).toHaveLength(2);
    expect(slot.querySelector('.first-life-oxidation-label')?.textContent).toBe('Great Oxidation');
  });

  it('moves the cursor with the moment, and hides it past the axis', () => {
    const { figure, cursor } = made();
    figure.update({ ma: 4000, ages: AGES });
    const at4000 = Number(cursor()?.getAttribute('x1'));
    figure.update({ ma: 3000, ages: AGES });
    expect(Number(cursor()?.getAttribute('x1'))).toBeGreaterThan(at4000);
    expect(cursor()?.getAttribute('display')).toBeNull();
    figure.update({ ma: 2000, ages: AGES });
    expect(cursor()?.getAttribute('display')).toBe('none');
  });

  it('says what each kind of evidence is, names leading, papers linked, and what the context rests on', () => {
    const { slot } = made();
    const listed = [...slot.querySelectorAll('[data-testid="first-life-evidence"] li')];
    expect(listed).toHaveLength(EVIDENCE.length);
    listed.forEach((item, index) => {
      const kind = EVIDENCE[index];
      expect(item.querySelector('strong')?.textContent).toBe(kind?.name);
      expect(item.textContent).toContain(plainText(kind?.defined.text ?? ''));
      expect(item.querySelectorAll('a')).toHaveLength(
        (kind?.defined.sources.length ?? -1) + citedIds(kind?.defined.text ?? '').length,
      );
    });
    expect(slot.querySelectorAll('[data-testid="first-life-shown"] li')).toHaveLength(SHOWN.length);
    expect(slot.querySelectorAll('[data-testid="first-life-context"] li')).toHaveLength(
      EARTH_MARKS.length +
        IMPACT_READINGS.length +
        LUCA_CLOCKS.length +
        CYANOBACTERIA_CLOCKS.length +
        1,
    );
  });

  it('folds the ten disputes, both ways, then what could not be read, last', () => {
    const { slot } = made();
    const notes = [...slot.querySelectorAll('details[data-note]')].map((note) =>
      note.getAttribute('data-note'),
    );
    expect(notes).toEqual([...DISPUTES.map((dispute) => dispute.id), 'unread']);
    expect(DISPUTES).toHaveLength(10);
    for (const dispute of DISPUTES) expect(dispute.claims.length, dispute.id).toBeGreaterThan(1);
    const unread = slot.querySelector('details[data-note="unread"]');
    expect(unread?.textContent).toContain(plainText(UNREAD.text));
    expect(slot.querySelector('.finds-figure-body')?.lastElementChild?.contains(unread)).toBe(true);
  });
});
