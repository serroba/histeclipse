/**
 * The step down from the globe to the cubes, and back (#2075): the button that offers it beside
 * the globe on a phone (the list has its own on wider screens), the button that leads back, and
 * the view between them, over the globe, which draws nothing meanwhile. The view's code loads the
 * first time it is opened.
 */

import type { MetalId } from '../../../../data/metals';
import { needing } from '../../../../globe/layerCapabilities';
import type { LayerFactory } from '../../../../globe/layerHost';
import { element } from '../../../../ui/dom';
import { errorMessage } from '../../../../util/errors';
import { taken } from '../../pieces';
import type { Minerals } from '../model';
import type { CubeView, CubeViewOptions } from './cubeView';
import type { Room } from './stand';
import './cubes.css';

export interface CubesInput {
  readonly minerals: Minerals;
  readonly metal: MetalId;
  readonly year: number;
  /** Whether the reader is among the cubes, or on the globe with the way down offered. */
  readonly open: boolean;
}

export interface CubesDoor {
  readonly pick: (id: MetalId) => void;
  readonly go: (down: boolean) => void;
  /** Whether Escape has something else to put away first, such as the sources. */
  readonly busy: () => boolean;
  readonly notify: (message: string) => void;
  /** Loads the view: its own chunk, or a stand-in in the tests. */
  readonly loadView?: () => Promise<{
    readonly mountCubeView: (root: HTMLElement, options: CubeViewOptions) => CubeView;
  }>;
}

/** What the way down is called, on the list and on the phone's button. */
export const STEP_DOWN = 'See all of it as one cube';

/** The most of the view's width kept clear at its left for the panels there. */
const MOST_LEFT = 0.47;

/**
 * The view, and what the panels cover of it: the list and the date panel at the left, where the
 * list stands beside the cubes, or else the way back, over them on a phone.
 */
function roomIn(container: HTMLElement, back: HTMLElement): Room {
  const page = container.closest('#app');
  const boxOf = (panel: Element | null | undefined) => panel?.getBoundingClientRect();
  const { clientWidth: width, clientHeight: height } = container;
  const list = boxOf(container.querySelector('.halo-list:not([hidden])'));
  const date = boxOf(page?.querySelector('.hud'));
  const way = back.getBoundingClientRect();
  const beside = list !== undefined && list.width > 0;
  const top = taken(container, 'top');
  return {
    width,
    height,
    top: beside ? top : Math.max(top, way.bottom),
    bottom: taken(container, 'bottom'),
    left: beside ? Math.min(Math.max(list.right, date?.right ?? 0), width * MOST_LEFT) : 0,
    panels: [list, date, way]
      .filter((box) => box !== undefined)
      .map(({ left, top: from, right, bottom }) => [left, from, right, bottom]),
  };
}

function buttons({ go }: CubesDoor) {
  const down = element(
    'button',
    { type: 'button', class: 'cubes-way is-down', 'aria-label': STEP_DOWN, hidden: '' },
    'As one cube',
  );
  const back = element(
    'button',
    { type: 'button', class: 'cubes-way is-back', 'data-testid': 'cubes-back', hidden: '' },
    'Back to the globe',
  );
  down.addEventListener('click', () => {
    go(true);
  });
  back.addEventListener('click', () => {
    go(false);
  });
  return { down, back };
}

type LoadView = NonNullable<CubesDoor['loadView']>;

/** The view in its root: loaded when first shown, and let go, with its hold on the graphics card. */
function viewIn(
  root: HTMLElement,
  load: LoadView,
  options: Omit<CubeViewOptions, 'minerals' | 'still'>,
  failed: (error: unknown) => void,
) {
  let view: CubeView | null = null;
  let wanted: CubesInput | null = null;
  let loading = false;
  /** Made only if the reader has not gone back up meanwhile. */
  function made({ mountCubeView }: Awaited<ReturnType<LoadView>>): void {
    if (wanted === null) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    view = mountCubeView(root, { ...options, minerals: wanted.minerals, still });
    view.show(wanted.metal, wanted.year);
  }
  const show = (input: CubesInput): void => {
    wanted = input;
    view?.show(input.metal, input.year);
    if (view !== null || loading) return;
    loading = true;
    load()
      .then(made)
      .catch(failed)
      .finally(() => {
        loading = false;
      });
  };
  const fit = (): void => {
    view?.fit();
  };
  const close = (): void => {
    wanted = null;
    view?.dispose();
    view = null;
  };
  return { show, fit, close };
}

/** Leaves on Escape, before the page's own listeners: what Escape closes there is still open here. */
function onEscape(leaves: () => boolean, leave: () => void): () => void {
  const told = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !leaves()) return;
    event.preventDefault();
    event.stopPropagation();
    leave();
  };
  document.addEventListener('keydown', told, { capture: true });
  return () => {
    document.removeEventListener('keydown', told, { capture: true });
  };
}

const CAPTION = 'A made-up plain. The sizes are true.';

export function cubesLayer(door: CubesDoor): LayerFactory<CubesInput | null, 'coverEarth'> {
  const load = door.loadView ?? (() => import('./cubeView'));
  return needing(['coverEarth'], (host) => {
    const { container } = host;
    const { down, back } = buttons(door);
    const caption = element('p', { class: 'cubes-caption' }, CAPTION);
    const root = element(
      'div',
      { class: 'cube-view', 'data-testid': 'cube-view', hidden: '' },
      caption,
    );
    container.append(root, down, back);
    const room = (): Room => roomIn(container, back);
    const view = viewIn(root, load, { room, pick: door.pick }, (error) => {
      door.notify(`Could not show the cubes: ${errorMessage(error)}`);
      door.go(false);
    });
    // The page says on its root what its panels take, each time one opens, folds or grows.
    const watcher = new MutationObserver(view.fit);
    /** Whether the reader is among the cubes; null while the layer is off. */
    let open: boolean | null = null;
    const forget = onEscape(
      () => open === true && !door.busy(),
      () => {
        door.go(false);
      },
    );

    /** The way out of where the reader is now: the list's own way down, where there is a list. */
    function wayOut(): HTMLElement {
      const listed = container.querySelector<HTMLElement>('.halo-list:not([hidden]) .halo-door');
      return open === true ? back : (listed ?? down);
    }

    function turn(among: boolean): void {
      root.hidden = !among;
      document.documentElement.classList.toggle('is-among-cubes', among);
      host.coverEarth(among, 'cubes');
      watcher.disconnect();
      const page = container.closest('#app');
      if (among && page !== null) watcher.observe(page, { attributeFilter: ['style'] });
      if (!among) view.close();
    }

    return {
      update(input) {
        const before = open;
        open = input?.open ?? null;
        down.hidden = open !== false;
        back.hidden = open !== true;
        if ((before === true) !== (open === true)) turn(open === true);
        // The button pressed is gone: the keyboard goes on from the one that undoes it.
        if (before !== null && open !== null && before !== open) {
          wayOut().focus({ preventScroll: true });
        }
        if (input?.open === true) view.show(input);
      },
      dispose() {
        forget();
        if (open === true) turn(false);
        for (const each of [root, down, back]) each.remove();
      },
    };
  });
}
