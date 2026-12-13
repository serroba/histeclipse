/**
 * The magnetic field's polarity along deep time's slider, as geologists draw it: black where it
 * pointed as today (normal), white where it was reversed, striped where it reversed too often to
 * draw, and faint where the record does not reach. Its words are for screen readers and the
 * tooltip; the deep-time notes say the same at the moment shown.
 *
 * DOM glue, covered by the Playwright suite; the spans are worked out in `deepTime/earthState`,
 * once per scale and span shown: they do not depend on the moment, which changes every frame as
 * deep time plays (#670).
 */

import type { PolarityScale } from '../data/polarity';
import { polaritySpans, type PolaritySpan } from '../deepTime/earthState';
import { element } from './dom';
import { markTerm } from './terms';
import './polarityStrip.css';

export interface PolarityStrip {
  readonly root: HTMLElement;
  /**
   * Draw the field's spans, from `scale` where it has loaded, from `oldest` Ma to `youngest`
   * (today, unless the bar shows a part of its span, #1074).
   */
  render(scale: PolarityScale | null, oldest: number, youngest?: number): void;
}

const WORDS: Readonly<Record<PolaritySpan['polarity'], string>> = {
  normal: 'normal, as today',
  reversed: 'reversed',
  mixed: 'reversing often',
  unknown: 'not known',
};

export function createPolarityStrip(): PolarityStrip {
  const bar = element('div', { class: 'polarity-bar' });
  const root = element(
    'div',
    {
      class: 'polarity-strip',
      'data-testid': 'polarity-strip',
      role: 'img',
    },
    element(
      'span',
      { class: 'polarity-label', 'aria-hidden': 'true' },
      element('span', { class: 'polarity-label-long' }, 'Magnetic field: black as today · '),
      element('span', { class: 'polarity-label-short' }, 'Magnetic: black as now · '),
      'white reversed',
    ),
    bar,
  );
  // What it shows, on a tap: few readers know the field flips (#1571).
  markTerm(
    root,
    'Earth’s magnetic field flips now and then, so a compass would point south. Black: the field as it is today; white: reversed; stripes: flipping often. It is a clock too: rock keeps the field it formed in, so a section of rock carries the same barcode, and where it fits, it takes the barcode’s ages.',
  );
  // The scale and span last drawn.
  let drawnScale: PolarityScale | null = null;
  let drawnSpan = '';
  return {
    root,
    render(scale, oldest, youngest = 0) {
      const key = `${String(oldest)}:${String(youngest)}`;
      if (scale === drawnScale && key === drawnSpan) return;
      drawnScale = scale;
      drawnSpan = key;
      const length = oldest - youngest;
      const spans = polaritySpans(scale, oldest, youngest);
      bar.replaceChildren(
        ...spans.map(({ young, old, polarity }) => {
          const span = element('span', {
            class: `polarity-span is-${polarity}`,
            'data-polarity': polarity,
          });
          span.style.left = `${String(((oldest - old) / length) * 100)}%`;
          span.style.width = `${String(((old - young) / length) * 100)}%`;
          return span;
        }),
      );
      const reversals = spans.filter(({ polarity }) => polarity === 'reversed').length;
      root.setAttribute(
        'aria-label',
        `Magnetic polarity over the span: ${spans
          .filter(({ old, young }) => (old - young) / length > 0.05)
          .map(({ polarity }) => WORDS[polarity])
          .join(', then ')} from today back; ${String(reversals)} reversed spells drawn.`,
      );
    },
  };
}
