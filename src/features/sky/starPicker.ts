import { estimatedStars, destinationFor } from '../../data/starVisits';
import { systems } from '../../data/planetarySystems';
import { planetReports } from '../../data/planetReports';
import type { HipStars } from '../../data/skyCultures';
import type { StarNames } from '../../data/starNames';
import type { SkyScene } from '../../sky/skyScene';
import type { StarFrame, StarSpot } from '../../sky/starFrame';
import { element } from '../../ui/dom';
import { holdStar } from '../../ui/starArrival';
import type { PartContext } from '../part';
import extraStars from './extraStars.json';
import './starPicker.css';

interface Star {
  index: number;
  hip: number;
  name: string;
  designation: string;
  distance: string;
  planets: string;
}

/** Sky rows and nearby-star rows have different orderings. Join only by HIP number. */
export function visitableStars(
  hip: HipStars,
  index: ReadonlyMap<number, number>,
  names: StarNames,
  brightNumbers: readonly number[],
): Star[] {
  const named = new Map(names.stars.map((row) => [row[1], row]));
  const hosts = new Map(systems.map((s) => [s.hip, s]));
  const stars: Star[] = [];
  function identification(id: number) {
    const star = named.get(id);
    const estimate = estimatedStars.get(id);
    return {
      name: star?.[2] ?? hosts.get(id)?.name ?? estimate?.name,
      designation: star?.[3] ?? estimate?.bayer ?? 'HIP ' + String(id),
    };
  }
  function add(id: number, sky: number | undefined, parallax: number | null | undefined) {
    const { name, designation } = identification(id);
    const system = hosts.get(id);
    if (sky === undefined || name === undefined || typeof parallax !== 'number' || parallax <= 0)
      return;
    const report = system?.parallax === parallax ? planetReports(system.planets) : null;
    const distance = String(Number((3261.563777 / parallax).toPrecision(3))) + ' ly';

    stars.push({
      index: sky,
      hip: id,
      name,
      designation,
      distance: estimatedStars.has(id) ? 'roughly ' + distance : distance,
      planets: report ? [report.count, report.status].filter(Boolean).join(' · ') : '',
    });
  }
  hip.hip.forEach((id, row) => {
    add(id, index.get(id), hip.parallax[row]);
  });
  // Isolated HR matches verified by scripts/sky_matches.py. No second
  // copy of the neighbourhood catalogue is needed to show the rings.
  const byHr = new Map(brightNumbers.map((hr, i) => [hr, i]));
  for (const [hipId, hr, parallax] of extraStars) {
    if (hipId !== undefined && hr !== undefined) add(hipId, byHr.get(hr), parallax);
  }
  return stars.sort((a, b) => Number(!!b.planets) - Number(!!a.planets));
}

interface Mark {
  star: Star;
  button: HTMLButtonElement;
  spot: StarSpot;
}

function marker(star: Star) {
  return element('button', {
    type: 'button',
    class: star.planets ? 'sky-star has-planets' : 'sky-star',
    title: star.name,
    'aria-label': [star.name, star.planets].filter(Boolean).join(' · '),
  });
}

function starCard(star: Star, visit: () => void, dismiss: () => void) {
  const close = element('button', { type: 'button', 'aria-label': 'Close star details' }, '×');
  close.addEventListener('click', dismiss);
  const info = element(
    'div',
    {},
    element('strong', {}, star.name),
    element('span', { class: 'sky-designation' }, star.designation + ' · '),
    star.distance,
  );
  const card = element('section', { class: 'sky-star-card', 'aria-label': star.name }, info, close);
  if (star.planets) info.append(element('div', {}, star.planets));
  const go = element('button', { type: 'button', class: 'sky-visit' }, 'Visit star');
  go.addEventListener('click', visit);
  card.insertBefore(go, close);
  return card;
}

/** Keep the return look in the URL throughout. Only the drawing moves until arrival. */
async function fly(
  scene: Pick<SkyScene, 'markStars' | 'glideTo' | 'setLook'>,
  store: PartContext['store'],
  container: HTMLElement,
  target: Mark,
): Promise<void> {
  const before = store.get();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const { azimuth, altitude } = target.spot;
    const reached = await scene.glideTo({ azimuth, altitude, fov: 1 }, 900);
    if (!reached) return;
    const release = () => {
      scene.setLook(store.get().look);
    };
    const now = store.get();
    if (
      now.mode !== 'sky' ||
      now.investigation ||
      now.time !== before.time ||
      now.location !== before.location ||
      now.exo !== null
    ) {
      release();
      return;
    }
    const box = container.getBoundingClientRect();
    holdStar(container.ownerDocument, {
      x: box.left + target.spot.x,
      y: box.top + target.spot.y,
      release,
    });
  }
  store.set((state) => ({ ...state, exo: destinationFor(target.star.hip) }));
}

function selection(container: HTMLElement, frame: () => StarFrame, visit: (mark: Mark) => void) {
  let selected: Mark | undefined;
  let card: HTMLElement | undefined;

  function clear() {
    const hadCard = !!selected;
    selected?.button.removeAttribute('aria-pressed');
    selected = undefined;
    card?.remove();
    card = undefined;
    return hadCard;
  }

  function position(mark: Mark) {
    if (!card) return;
    const { top, bottom } = frame();
    card.classList.toggle('is-compact', bottom - top < 210);
    const above = mark.spot.y > (top + bottom) / 2 + 1;
    card.style.top = above ? String(top + 6) + 'px' : '';
    card.style.bottom = above ? '' : String(container.clientHeight - bottom + 6) + 'px';
  }

  function select(mark: Mark) {
    const same = selected === mark;
    clear();
    if (same) return;
    selected = mark;
    mark.button.setAttribute('aria-pressed', 'true');
    const dismiss = () => {
      clear();
      mark.button.focus({ preventScroll: true });
    };
    card = starCard(
      mark.star,
      () => {
        dismiss();
        visit(mark);
      },
      dismiss,
    );
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        dismiss();
      }
    });
    container.append(card);
    position(mark);
    card.querySelector('button')?.focus({ preventScroll: true });
  }

  return {
    clear,
    select,
    moved: (mark: Mark, visible: boolean) => {
      if (selected !== mark) return;
      if (visible) position(mark);
      else clear();
    },
  };
}

function starLayer(container: HTMLElement) {
  const layer = element('div', { class: 'sky-star-layer' });
  container.insertBefore(layer, container.querySelector('.sky-labels'));
  // A tap is handled on pointerup. Suppress the touch browser's second hit test
  // so it can't activate a control that just appeared beneath the finger.
  layer.addEventListener(
    'touchstart',
    (event) => {
      event.preventDefault();
    },
    { passive: false },
  );
  return layer;
}

export function starPicker(
  container: HTMLElement,
  scene: Pick<SkyScene, 'markStars' | 'glideTo' | 'setLook'>,
  store: PartContext['store'],
  stars: Star[],
): { clear(): boolean; show(on: boolean): void } {
  const layer = starLayer(container);
  const hud = container.ownerDocument.querySelector('.hud');
  const marks = new Map<Star, Mark>();
  let frame: StarFrame;
  let flying = false;
  let enabled = false;
  const { clear, select, moved } = selection(
    container,
    () => frame,
    (mark) => {
      flying = true;
      layer.hidden = true;
      void fly(scene, store, container, mark).finally(() => {
        flying = false;
        layer.hidden = !enabled;
      });
    },
  );
  function draw(next: StarFrame) {
    frame = next;
    const placed: StarSpot[] = [];
    const panel = hud?.getBoundingClientRect();
    for (const star of stars) {
      const spot = next.spot(star.index);
      let mark = marks.get(star);
      if (
        !spot ||
        (panel && spot.x < panel.right + 20 && spot.y < panel.bottom + 20) ||
        placed.some((p) => Math.abs(p.x - spot.x) < 40 && Math.abs(p.y - spot.y) < 40)
      ) {
        if (mark) {
          moved(mark, false);
          mark.button.remove();
          marks.delete(star);
        }
        continue;
      }
      placed.push(spot);
      if (!mark) {
        const button = marker(star);
        const added = { star, button, spot };
        // Gestures dispatch one click after a tap. Ignore the browser's follow-up
        // pointer click, keeping keyboard and assistive clicks.
        button.addEventListener('click', (event) => {
          if (event.detail === 0) select(added);
        });
        layer.append(button);
        marks.set(star, added);
        mark = added;
      }
      mark.spot = spot;
      mark.button.style.transform = `translate(${String(spot.x)}px, ${String(spot.y)}px)`;
      moved(mark, true);
    }
  }

  return {
    clear,
    show(on: boolean) {
      if (enabled === on) return;
      enabled = on;
      if (!on) {
        clear();
        if (flying) scene.setLook(store.get().look, true);
      }
      layer.hidden = !on;
      scene.markStars(on ? draw : null);
    },
  };
}
