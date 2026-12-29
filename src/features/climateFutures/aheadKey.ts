/**
 * Beside the globe over the years, while Temperature colours it (#2181): whether the map is
 * measured or projected, what its colours are, and its sources a tap away. A measured map is
 * named by its five years; a projected one by its level of global warming, with its hatching and
 * when the path passed the level. Before the path's first level, the latest measured map stays,
 * and the key says when the projections begin.
 */

import type { LayerFactory } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import { aheadText, aheadTiming, aheadTitle, type Ahead } from './ahead';
import { agreementKey, scale } from './panel';
import type { MeasuredMap } from './record';
import { curveMapKey } from './curveMapKey';
import './ahead.css';

export interface KeyView {
  /** The measured map on the globe, if one is. */
  readonly measured: Pick<MeasuredMap, 'from' | 'to'> | null;
  /** Where the path stands, past today. */
  readonly ahead: Ahead | null;
  readonly year: number;
  readonly curve?: 'temperature' | 'natural';
  readonly back?: string;
  readonly failed?: boolean;
}

export interface KeyWords {
  readonly title: string;
  readonly said: string;
  readonly timing: string;
}

/** What the key says of the map on the globe. */
export function keyWords({ measured, ahead, year, failed }: KeyView): KeyWords {
  if (measured === null) {
    return ahead === null
      ? {
          title: failed === true ? 'Could not load measurements.' : 'Loading measurements…',
          said: '',
          timing: '',
        }
      : { title: aheadTitle(ahead), said: aheadText(ahead), timing: aheadTiming(ahead) };
  }
  const title = `Measured, ${String(measured.from)}–${String(measured.to)}`;
  if (ahead?.passed === null) {
    return {
      title,
      said: `${aheadText(ahead)} Until then the globe keeps the latest years measured.`,
      timing: '',
    };
  }
  return {
    title,
    said: 'How much warmer or colder each place was than in 1850–1900, on average over these five years. Uncoloured where there are too few records.',
    timing: year > measured.to ? 'The latest five years on this map.' : '',
  };
}

/** From blue for colder to the projections' own colours for warmer (measuredLayer.ts). */
function measuredScale(): HTMLElement {
  const ticks = ['≤−4°C', '−2', '0', '+2', '+4', '+6', '+8', '≥10'];
  return element(
    'div',
    { class: 'climate-scale is-measured' },
    element('div', { class: 'climate-ramp' }),
    element('div', { class: 'climate-ticks' }, ...ticks.map((tick) => element('span', {}, tick))),
  );
}

/** The key; `showSources` opens the sources of the map shown. Null takes it away. */
export function aheadKey(
  showSources: (why: 'temperature' | 'futures') => void,
  returnToProjection: () => void,
  toggleMap?: () => void,
): LayerFactory<KeyView | null> {
  return (host) => {
    const compact =
      toggleMap && curveMapKey(host.container, toggleMap, showSources, measuredScale());
    const back = element('button', { type: 'button', class: 'climate-pick', hidden: '' });
    back.addEventListener('click', () => {
      returnToProjection();
      requestAnimationFrame(() => {
        root
          .closest('.globe-panels-list')
          ?.querySelector<HTMLElement>('.climate-panel .climate-close')
          ?.focus();
      });
    });
    const title = element('p', { class: 'climate-ahead-title' });
    const said = element('p', { class: 'climate-ahead-said' });
    const timing = element('span', { class: 'climate-ahead-timing' });
    const record = element('div', { class: 'climate-ahead-legend' }, measuredScale());
    const projection = element(
      'div',
      { class: 'climate-ahead-legend' },
      scale('temperature'),
      agreementKey(),
    );
    let why: 'temperature' | 'futures' = 'futures';
    const sources = element('button', { type: 'button', class: 'climate-sources' });
    sources.addEventListener('click', () => {
      showSources(why);
    });
    const root = element(
      'section',
      { class: 'climate-ahead', 'aria-label': 'Temperature on the globe', hidden: '' },
      title,
      record,
      projection,
      said,
      // The sources end the last line of words, not a row of their own.
      element('p', { class: 'climate-ahead-fine' }, timing, ' ', sources),
      back,
    );
    joinGlobePanels(host.container, root, 0);
    function updatePanel(view: KeyView | null): void {
      root.hidden = view === null;
      if (view === null) {
        sayOnStrip(root, null);
        return;
      }
      const words = keyWords(view);
      back.hidden = view.back === undefined;
      back.textContent = view.back ?? '';
      title.textContent = words.title;
      sayOnStrip(root, view.measured === null ? null : words.title);
      said.textContent = words.said;
      timing.textContent = words.timing;
      const { measured, ahead } = view;
      why = measured === null ? 'futures' : 'temperature';
      sources.textContent = measured === null ? 'IPCC sources' : 'Berkeley Earth and sources';
      record.hidden = measured === null;
      // Before the first level there is no projected map, so no key to read it by.
      projection.hidden = measured !== null || ahead === null || ahead.passed === null;
      sources.hidden = measured === null && ahead === null;
      root.dataset['level'] =
        ahead?.passed === null
          ? 'none'
          : measured === null
            ? String(ahead?.passed.level ?? 'none')
            : 'measured';
    }
    return {
      update(view) {
        const curve = view?.curve !== undefined;
        compact?.(curve ? view : null, curve ? keyWords(view) : null);
        updatePanel(curve ? null : view);
      },
    };
  };
}
