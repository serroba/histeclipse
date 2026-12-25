import { element } from './dom';
import { attachFoldingSheet, type FoldingSheetParts } from './foldingSheet';
import { mobileSheet, responsiveSheet } from './mobileSheet';

/** The timeline stays pinned while charts, presets and evidence scroll as one. */
function attachScienceSheet(
  parts: FoldingSheetParts,
  chart: HTMLElement,
  row: HTMLElement,
  caption: HTMLElement,
): void {
  const { root, details, handle } = parts;
  responsiveSheet((mobile) => {
    if (!mobile) return attachFoldingSheet(parts);
    const original = Array.from(root.children);
    const body = element('div', { class: 'science-body', id: 'time-and-layers' });
    handle.remove();
    root.prepend(body);
    body.append(chart, row, caption, details);
    const sheet = mobileSheet({ root, body, clock: true, initial: 'map' });
    // A story opens with its figure until the reader chooses a position.
    function reveal() {
      if (!root.hasAttribute('data-following') && chart.querySelector(':scope > :not([hidden])'))
        sheet.offerChart();
    }
    const observer = new MutationObserver(reveal);
    observer.observe(chart, { childList: true, subtree: true, attributeFilter: ['hidden'] });
    reveal();
    return () => {
      observer.disconnect();
      sheet.dispose();
      root.replaceChildren(...original);
    };
  });
}

export function scienceBar(
  chartSlot: HTMLElement,
  details: HTMLElement,
  presets: HTMLElement[],
  controls: HTMLElement[],
  label: (Node | string)[],
): HTMLElement {
  const handle = element(
    'button',
    { type: 'button', class: 'deep-handle', 'aria-controls': 'deep-details' },
    element('span', { class: 'deep-handle-grip', 'aria-hidden': 'true' }),
  );
  const row = element('div', { class: 'time-scale-row' }, ...presets);
  const caption = element('div', { class: 'deep-label' }, ...label);
  const root = element(
    'nav',
    { class: 'deep-time', 'aria-label': 'Deep time', hidden: '' },
    handle,
    row,
    chartSlot,
    element('div', { class: 'deep-controls' }, ...controls),
    caption,
    details,
  );
  attachScienceSheet(
    {
      root,
      handle,
      details,
      storageKey: 'histeclipse.deepSheet',
      ignore: 'input, select, .deep-controls, .deep-chart-slot',
    },
    chartSlot,
    row,
    caption,
  );

  return root;
}
