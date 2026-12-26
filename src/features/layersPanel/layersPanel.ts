/**
 * Optional layers on the globe, switched on and off like Windy's, from one panel for all of
 * time: grouped by what they show, each saying when the moment shown lies outside its data. A
 * layer that draws on other spans is greyed, says which, and offers to go there; it can still be
 * turned on, and draws once the span is one of its own. The panel does not block the globe: the
 * reader can change the date with it open and watch the layers change. The stories of life are
 * offered in Life, which the Life group opens (#2246).
 */

import type { AbsentStep } from '../../state/activeLayers';
import {
  aheadDoor,
  bordersSelect,
  boundaryLink,
  layerAbout,
  layerFilter,
  storiesDoor,
  curvesDoor,
} from './layerRows';
import { TRAVEL_ADDS } from '../../ui/historyTrack';
import { elsewhereNote, PANEL_GROUPS, layerNote } from '../../state/layerCatalog';
import { SPAN_LABELS, type BorderSource, type Layer, type Span } from '../../state/viewState';
import { onPaths } from '../../time/present';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { layerIcon, uiIcon } from '../../ui/icons';
import './layersPanel.css';

interface LayersView {
  readonly layers: ReadonlySet<Layer>;
  readonly borders: BorderSource;
  /** Astronomical year shown. */
  readonly year: number;
  /** The present year, up to which Cliopatria's latest borders carry on. */
  readonly present: number;
  /** The span of time shown, which decides the layers that draw. */
  readonly span: Span;
  /** Whether the panel applies to the view: the globe. */
  readonly visible: boolean;
  /** What a layer says about what it draws now, where that depends on loaded data. */
  readonly said?: ReadonlyMap<Layer, string>;
  /** A step a layer offers from what it shows, such as going to the time a rock formed. */
  readonly actions?: ReadonlyMap<Layer, { readonly label: string; readonly run: () => void }>;
  /** Whether the travel view is on, which draws the year's ice and sea whatever the layers. */
  readonly travelling?: boolean;
  /** The layers on with nothing here (#751), as their chips say: why, and their step. */
  readonly absent?: ReadonlyMap<Layer, AbsentStep>;
}

export interface LayersPanel {
  readonly button: HTMLButtonElement;
  readonly dialog: HTMLDialogElement;
  /** Open the panel from `opener` (#752): the focus goes back to it when the panel closes. */
  open: (opener: HTMLElement) => void;
  render(view: LayersView): void;
}

export function createLayersPanel(
  onLayer: (layer: Layer, on: boolean) => void,
  onSource: (source: BorderSource) => void,
  /** Go to a span a layer draws on, at a moment of the layer's own if it has one. */
  onSpan: (span: Span, ma?: number) => void,
  /** The book that says where a layer comes from, beside its name. */
  why?: (layer: Layer, label: string) => HTMLElement,
  /** Open Life's Stories shelf, where the stories are offered (#2246). */
  onStories?: () => void,
  /** Open Climate futures, in the years ahead (#2286). */
  onAhead?: () => void,
): LayersPanel {
  const signpost = aheadDoor(shut, onAhead);
  const button = element(
    'button',
    {
      type: 'button',
      class: 'layers-open',
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
      'aria-controls': 'layers-panel',
    },
    uiIcon('layers'),
    element('span', { class: 'icon-label' }, 'Layers'),
  );
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
  const source = bordersSelect(onSource);

  const boxes = new Map<Layer, HTMLInputElement>();
  const notes = new Map<Layer, HTMLElement>();
  const actionButtons = new Map<Layer, HTMLButtonElement>();
  const runs = new Map<Layer, () => void>();
  const items = new Map<Layer, HTMLElement>();
  const wheres = new Map<Layer, HTMLElement>();
  const choices = new Map(
    PANEL_GROUPS.flatMap((group) => group.layers.map((layer) => [layer.id, layer] as const)),
  );
  const groups = PANEL_GROUPS.map((group) =>
    element(
      'fieldset',
      { class: 'layers-group' },
      element('legend', {}, group.name),
      ...group.layers.map((layer) => {
        const box = element('input', { type: 'checkbox', class: 'layer-box' });
        box.addEventListener('change', () => {
          onLayer(layer.id, box.checked);
        });
        boxes.set(layer.id, box);
        const note = element('p', {
          class: 'layer-note',
          'data-testid': `layer-note-${layer.id}`,
          hidden: '',
        });
        notes.set(layer.id, note);
        const action = element('button', { type: 'button', class: 'layer-action', hidden: '' });
        action.addEventListener('click', () => {
          runs.get(layer.id)?.();
        });
        actionButtons.set(layer.id, action);
        // Where a layer that draws elsewhere does draw, as on the switch: a tap turns it on there.
        const [first] = layer.spans;
        const where = element(
          'button',
          {
            type: 'button',
            class: 'layer-where',
            hidden: '',
            'aria-label': `Show ${layer.label} on ${layer.spans.map((span) => SPAN_LABELS[span]).join(' or ')}`,
            title:
              layer.arrive === undefined
                ? `Turn on and go to ${first === undefined ? '' : SPAN_LABELS[first]}`
                : `Turn on and go to ${layer.arrive.label}`,
          },
          layer.spans.map((span) => SPAN_LABELS[span]).join(' · '),
          ' ›',
        );
        where.addEventListener('click', () => {
          if (first === undefined) return;
          onLayer(layer.id, true);
          onSpan(first, layer.arrive?.ma);
        });
        wheres.set(layer.id, where);
        const item = element(
          'div',
          { class: 'layer-item' },
          element(
            'div',
            { class: 'layer-row' },
            element(
              'label',
              { class: 'layer-label' },
              box,
              layerIcon(layer.id),
              element('span', { class: 'layer-name' }, layer.label),
            ),
            ...(why === undefined ? [] : [why(layer.id, layer.label)]),
            where,
          ),
          ...layerAbout(layer),
          ...boundaryLink(layer.boundary, () => {
            onLayer('boundaries', true);
          }),
          ...(layer.id === 'empires' ? [source] : []),
          note,
          action,
        );
        items.set(layer.id, item);
        return item;
      }),
      ...(group.name === 'Life' ? storiesDoor(shut, onStories) : []),
      ...(group.name === 'Climate' ? [signpost.root, curvesDoor(shut)] : []),
    ),
  );

  const travelNote = element(
    'p',
    { class: 'layer-note layers-travel', 'data-testid': 'layers-travel', hidden: '' },
    TRAVEL_ADDS,
  );
  const dialog = element(
    'dialog',
    { id: 'layers-panel', class: 'famous-dialog layers-dialog', 'aria-labelledby': 'layers-title' },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'layers-title' }, 'Layers'),
      close,
    ),
    layerFilter(groups),
    travelNote,
    ...groups,
  );

  function shut(): void {
    if (dialog.open) dialog.close();
  }
  // Who opened the panel: Layers, or the dock's Add (#752); the focus goes back to it.
  let opener: HTMLElement = button;
  function open(from: HTMLElement): void {
    // Not modal: the globe and the date stay in reach while layers are chosen.
    // Explore takes the same side (#727): one of them at a time.
    document.querySelector<HTMLDialogElement>('dialog.explore-dialog[open]')?.close();
    opener = from;
    dialog.show();
    // Marked on the page, so an event's clock gives way while the sheet is open (#1700).
    document.documentElement.dataset['layersOpen'] = '';
    button.setAttribute('aria-expanded', 'true');
  }
  button.addEventListener('click', () => {
    if (dialog.open) shut();
    else open(button);
  });
  close.addEventListener('click', shut);
  dialog.addEventListener('close', () => {
    delete document.documentElement.dataset['layersOpen'];
    button.setAttribute('aria-expanded', 'false');
    // Back to the opener, unless the reader has gone on elsewhere.
    const at = document.activeElement;
    if (at === null || at === document.body || dialog.contains(at)) opener.focus();
    opener = button;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') shut();
  });

  return {
    button,
    dialog,
    open,
    render({ layers, borders, year, present, span, visible, said, actions, travelling, absent }) {
      runs.clear();
      travelNote.hidden = travelling !== true;
      signpost.render(span === 'years' && onPaths(year) ? year : null);
      const here = (layer: Layer): boolean => choices.get(layer)?.spans.includes(span) ?? true;
      for (const [layer, action] of actionButtons) {
        const choice = choices.get(layer);
        const to = choice?.spans[0];
        // On a span the layer does not draw on, the way to one it does.
        const offered = !layers.has(layer)
          ? undefined
          : here(layer) || to === undefined
            ? (absent?.get(layer)?.step ?? actions?.get(layer))
            : {
                label: `Go to ${choice?.arrive?.label ?? SPAN_LABELS[to]}`,
                run: () => {
                  onSpan(to, choice?.arrive?.ma);
                },
              };
        action.hidden = offered === undefined;
        action.textContent = offered?.label ?? '';
        if (offered !== undefined) runs.set(layer, offered.run);
      }
      button.hidden = !visible;
      if (!visible) shut();
      for (const [layer, box] of boxes) {
        box.checked = layers.has(layer);
        const elsewhere = !here(layer);
        const gone = absent?.get(layer);
        items.get(layer)?.classList.toggle('is-elsewhere', elsewhere || gone !== undefined);
        const where = wheres.get(layer);
        if (where !== undefined) where.hidden = !elsewhere;
        const note = notes.get(layer);
        const choice = choices.get(layer);
        if (note === undefined || choice === undefined) continue;
        const text = !layers.has(layer)
          ? null
          : elsewhere
            ? elsewhereNote(choice)
            : (said?.get(layer) ??
              layerNote(layer, year, borders, present) ??
              (gone === undefined ? null : `Nothing here: ${gone.why}.`));
        note.hidden = text === null;
        // A note may cite a study, as a link (#1626): built again only when its words change.
        if (note.dataset['text'] !== (text ?? '')) {
          note.dataset['text'] = text ?? '';
          note.replaceChildren(...citedText(text ?? ''));
        }
      }
      source.hidden = !layers.has('empires') || !here('empires');
      source.value = borders;
    },
  };
}
