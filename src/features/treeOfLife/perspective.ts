import { crossPerspective } from './perspectiveMotion';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import type { LineagesView, ViewState } from '../../state/viewState';
import type { Place } from '../../data/lineages';
import './perspective.css';

export function perspectives(life: boolean): { root: HTMLElement; change: HTMLButtonElement } {
  const earth = element('button', { type: 'button', 'aria-pressed': String(!life) }, 'Earth');
  const tree = element('button', { type: 'button', 'aria-pressed': String(life) }, 'Life');
  const root = element(
    'div',
    { class: 'earth-life', role: 'group', 'aria-label': 'Perspective' },
    earth,
    tree,
  );
  (life ? tree : earth).disabled = true;
  return { root, change: life ? earth : tree };
}

export interface Handoff {
  enter: () => (Place & { zoom: number }) | undefined;
  earth: (view: LineagesView, where: (Place & { zoom?: number }) | undefined) => void;
}

/** Share the active place and age while keeping the last tree configuration in this session. */
export function earthLife(
  context: Pick<PartContext, 'store' | 'goToDeepTime'>,
  zoomTo?: (distance: number) => void,
  focus?: HTMLElement,
): Handoff & { root: HTMLElement; render: (state: ViewState) => void } {
  const { store } = context;
  const { root, change } = perspectives(false);
  let last: LineagesView | undefined;
  let target: (Place & { zoom: number }) | undefined;
  root.hidden = true;
  function openCatalogue() {
    const { ma: earthAge, finds, camera } = store.get();
    const ma = treeAge(earthAge, last);
    if (ma === null) return;
    target = { ...camera.target, zoom: globeZoom(camera.distance) };
    const group = finds?.group ?? last?.group ?? defaultGroup(ma);
    const pick = finds?.pbdb ?? last?.pick ?? null;
    const site = finds ? finds.site : last?.site;
    const lineages: LineagesView = {
      group,
      pick,
      at: ma,
      globe: true,
      ...(last?.depth ? { depth: true } : {}),
      ...(site === undefined ? {} : { site }),
    };
    crossPerspective(true, () => {
      store.set((state) => ({ ...state, lineages }));
    });
  }
  change.addEventListener('click', openCatalogue);
  if (focus) {
    const browse = element('button', { type: 'button', class: 'focus-browse' }, 'All groups');
    browse.addEventListener('click', openCatalogue);
    root.append(focus, browse);
  }
  return {
    root,
    render(state) {
      if (state.lineages) last = state.lineages;
      const age = treeAge(state.ma, last);
      root.hidden =
        age === null ||
        state.mode !== 'globe' ||
        (state.deepScale !== 'all' && !state.finds && !last);
      root.toggleAttribute('data-return-age', age !== null && age !== state.ma);
      change.textContent =
        age === null || age === state.ma ? 'Life' : 'Life · ' + String(age) + ' Ma';
    },
    enter() {
      const place = target;
      target = undefined;
      return place;
    },
    earth(view, where) {
      const { group, pick, site, at } = view;
      if (at === undefined) return;
      last = view;
      const finds =
        pick === null ? null : { group, pbdb: pick, ...(site === undefined ? {} : { site }) };
      const point = where ?? store.get().camera.target;
      crossPerspective(false, () => {
        store.set((state) => ({ ...state, lineages: null, finds: null }));
        context.goToDeepTime(at, 'fossils', {
          latitude: point.latitude,
          longitude: point.longitude,
        });
        if (
          where?.zoom !== undefined &&
          Math.abs(globeZoom(store.get().camera.distance) - where.zoom) > 0.001
        )
          zoomTo?.(Math.hypot(1, fitDistance / where.zoom));
        store.set((state) => ({ ...state, finds }));
      });
    },
  };
}

function defaultGroup(ma: number) {
  return ma > 252 ? 'trilobites' : ma >= 66 ? 'dinosaurs' : 'mammals';
}

// Match the projected radius of Earth in the main camera's 40° field of view.
const fitDistance = 1 / (0.92 * Math.tan(Math.PI / 9));
function globeZoom(distance: number) {
  return Math.max(1, Math.min(6, fitDistance / Math.sqrt(Math.max(0.01, distance * distance - 1))));
}

// Ice excursions predate the fossil trees. Show the actual destination before switching.
function treeAge(ma: number | null, last: LineagesView | undefined) {
  return ma !== null && ma > 540 ? (last?.at ?? null) : ma;
}
