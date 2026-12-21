import { element } from '../ui/dom';
import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import type { Earth } from './earth';
import type { Surface } from './surface';
import type { RecordPin } from './world';
import type { Clock } from './sheet';

export function action(label: string, run: () => void, text = label): HTMLButtonElement {
  const button = element('button', { type: 'button', 'aria-label': label }, text);
  button.addEventListener('click', run);
  return button;
}

export function highlight(pin: RecordPin | undefined): void {
  for (const marker of document.querySelectorAll<HTMLElement>('[data-atlas-id]')) {
    marker.classList.toggle('atlas-selected', marker.dataset['atlasId'] === pin?.id);
  }
}

function zoomTools(dialog: HTMLDialogElement, map: Surface, earth: Earth, store: Store<ViewState>) {
  function zoom(factor: number): void {
    if (dialog.dataset['view'] === 'globe') earth.zoomTo(store.get().camera.distance / factor);
    else map.zoom(factor);
  }
  return element(
    'div',
    { class: 'atlas-tools' },
    action(
      'Zoom out',
      () => {
        zoom(0.67);
      },
      '−',
    ),
    action(
      'Zoom in',
      () => {
        zoom(1.5);
      },
      '+',
    ),
    action(
      'Fit world',
      () => {
        if (dialog.dataset['view'] === 'globe') earth.zoomTo(3.2);
        else map.reset();
      },
      'Fit',
    ),
  );
}

function lineageButton(dialog: HTMLDialogElement, store: Store<ViewState>, time: Clock) {
  return action(
    'Life through time',
    () => {
      const { finds, ma } = store.get();
      if (!finds || ma === null) return;
      time.stopPlay();
      dialog.close();
      store.set((state) => ({
        ...state,
        lineages: {
          group: finds.group,
          pick: finds.pbdb,
          at: ma,
          ...(finds.site === undefined ? {} : { site: finds.site }),
        },
      }));
    },
    'Lineage',
  );
}

function viewHeader(
  round: HTMLElement,
  flat: HTMLElement,
  lineage: HTMLElement,
  close: HTMLElement,
) {
  return element(
    'header',
    {},
    element(
      'div',
      { class: 'atlas-modes', role: 'group', 'aria-label': 'Earth view' },
      round,
      flat,
    ),
    lineage,
    close,
  );
}
export function views(
  dialog: HTMLDialogElement,
  map: Surface,
  earth: Earth,
  store: Store<ViewState>,
  time: Clock,
  current: () => RecordPin | undefined,
): { toolbar: HTMLElement; tools: HTMLElement; lineage: HTMLButtonElement; reveal: () => void } {
  const flat = action(
    '2D map',
    () => {
      if (dialog.dataset['view'] !== 'globe') {
        map.cancel();
        return;
      }
      earth.detach();
      mode(false);
      map.enter(store.get().camera, !time.playing());
    },
    '2D',
  );
  function reveal(returning = false): void {
    if (!dialog.open) return;
    if (store.get().projection === 'map') store.set((s) => ({ ...s, projection: 'globe' }));
    if (returning) earth.setCamera(map.camera(), 'instant');
    mode(true);
    earth.attach(dialog);
    const pin = current();
    highlight(pin);
  }
  const round = action(
    '3D globe',
    () => {
      if (dialog.dataset['view'] === 'globe') return;
      if (time.playing()) reveal(true);
      else
        map.leave(() => {
          reveal(true);
        });
    },
    '3D',
  );
  function mode(globe: boolean): void {
    dialog.dataset['view'] = globe ? 'globe' : 'map';
    round.setAttribute('aria-pressed', String(globe));
    flat.setAttribute('aria-pressed', String(!globe));
  }
  const lineage = lineageButton(dialog, store, time);
  const close = action(
    'Close explorer',
    () => {
      dialog.close();
    },
    '×',
  );
  const toolbar = viewHeader(round, flat, lineage, close);
  const tools = zoomTools(dialog, map, earth, store);
  mode(false);
  dialog.addEventListener('close', () => {
    earth.detach();
    const pin = current();
    highlight(pin);
    if (dialog.dataset['view'] === 'map') earth.setCamera(map.camera(), 'instant');
    mode(false);
  });
  return { toolbar, tools, lineage, reveal };
}
