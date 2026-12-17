import { mapTools } from './lineageMapView';
import { wrap } from '../../atlas/world';
import { element } from '../../ui/dom';
import { focusLongitude, focusPlace, type Camera } from './lineageWorld';
import { sitesAt } from '../../data/lineages';
import type { Moment, Loaded } from './lineagesTree';
import './lineageWorld.css';

interface WorldControls {
  camera: Camera;
  show: (globe: boolean, now: Moment) => void;
}
export function worldControls(
  canvas: HTMLCanvasElement,
  change: (globe: boolean) => void,
  redraw: () => void,
  current: () => Moment | null,
): WorldControls {
  const camera = { flat: 1, longitude: 0 };
  let globe = false,
    longitude = 0,
    now: Moment | undefined;
  const map = element('button', { type: 'button' }, 'Map');
  const sphere = element('button', { type: 'button' }, 'Globe');
  const root = element(
    'div',
    { class: 'world-switch', role: 'group', 'aria-label': 'Fossil geography' },
    map,
    sphere,
  );
  let rotated = false;
  const animation = fold(camera, paint);
  const spin = (dx: number) => {
    if (!globe || animation.active()) return;
    rotated = true;
    longitude = wrap(longitude + dx);
    camera.longitude = longitude;
    redraw();
  };
  const turn = turnControls(canvas, spin, () => {
    const live = current();
    if (live) spin(focusLongitude(live) - longitude);
  });
  canvas.before(root);
  canvas.after(turn);
  const tools = mapTools(canvas, camera, redraw, () => {
    const live = current();
    return live ? focusPlace(live) : undefined;
  });
  map.addEventListener('click', () => {
    if (globe) change(false);
  });
  sphere.addEventListener('click', () => {
    if (!globe) {
      change(true);
      revealWorld(root);
    }
  });
  function paint(flat: number) {
    camera.flat = flat;
    camera.longitude = longitude;
    canvas.style.aspectRatio = String(1 / (1 - flat / 2));
    root.style.setProperty('--fold', String(1 - flat));
    redraw();
  }
  return {
    camera,
    show(next, moment) {
      const fresh =
        now?.data !== moment.data || now.picked !== moment.picked || now.site !== moment.site;
      if (fresh) rotated = false;
      if (!rotated) longitude = focusLongitude(moment);
      const first = !now;
      now = moment;
      map.setAttribute('aria-pressed', String(!next));
      sphere.setAttribute('aria-pressed', String(next));
      turn.hidden = !next;
      tools.hidden = next;
      canvas.classList.toggle('is-globe', next);
      canvas.tabIndex = 0;
      labelProjection(canvas, next);
      if (first) {
        globe = next;
        paint(next ? 0 : 1);
      } else if (next !== globe) {
        globe = next;
        animation.start(globe);
      } else if (fresh && globe && !animation.active()) paint(0);
    },
  };
}

function turnControls(canvas: HTMLCanvasElement, spin: (dx: number) => void, centre: () => void) {
  const left = element('button', { type: 'button', 'aria-label': 'Rotate globe west' }, '←');
  const right = element('button', { type: 'button', 'aria-label': 'Rotate globe east' }, '→');
  const home = element('button', { type: 'button' }, 'Recenter');
  const turn = element('div', { class: 'world-turn', hidden: '' }, left, home, right);
  left.addEventListener('click', () => {
    spin(-35);
  });
  right.addEventListener('click', () => {
    spin(35);
  });
  home.addEventListener('click', centre);
  canvas.addEventListener('keydown', (e) => {
    if (turn.hidden === true || !['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Home') centre();
    else spin(e.key === 'ArrowLeft' ? -15 : 15);
  });
  let start = 0,
    last = 0,
    drag = false,
    id: number | undefined;
  canvas.addEventListener('pointerdown', (e) => {
    drag = false;
    if (turn.hidden === true) return;
    id = e.pointerId;
    start = last = e.clientX;
    canvas.setPointerCapture(id);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (id !== e.pointerId) return;
    if (!drag && Math.abs(start - e.clientX) < 4) return;
    drag = true;
    spin(((last - e.clientX) * 150) / canvas.clientWidth);
    last = e.clientX;
  });
  canvas.addEventListener('lostpointercapture', () => {
    id = undefined;
  });
  canvas.addEventListener(
    'click',
    (e) => {
      if (drag) e.stopImmediatePropagation();
    },
    true,
  );
  return turn;
}

interface Hit {
  index: number;
  site: number;
}
export function bindMap(
  canvas: HTMLCanvasElement,
  lookup: (x: number, y: number) => Hit | undefined,
  hover: (over: { index: number; x: number; y: number } | null) => void,
  pick: (hit: Hit) => void,
): void {
  function local(event: MouseEvent) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left,
      y = event.clientY - box.top;
    return { x, y, hit: lookup(x, y) };
  }
  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons) {
      hover(null);
      return;
    }
    const { x, y, hit } = local(event);
    canvas.style.cursor = hit ? 'pointer' : '';
    hover(hit ? { x, y, index: hit.index } : null);
  });
  canvas.addEventListener('pointerleave', () => {
    hover(null);
  });
  canvas.addEventListener('click', (event) => {
    const { hit } = local(event);
    if (hit) pick(hit);
  });
}

function fold(camera: Camera, paint: (flat: number) => void) {
  let frame = 0;
  function start(globe: boolean) {
    cancelAnimationFrame(frame);
    frame = 0;
    const target = globe ? 0 : 1,
      from = camera.flat;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === target) {
      paint(target);
      return;
    }
    const start = performance.now();
    const duration = 620 * Math.sqrt(Math.abs(target - from));
    function step(time: number) {
      const t = Math.min(1, Math.max(0, (time - start) / duration));
      frame = t < 1 ? requestAnimationFrame(step) : 0;
      paint(t === 1 ? target : from + (target - from) * t * t * t * (10 + t * (6 * t - 15)));
    }
    frame = requestAnimationFrame(step);
  }
  return { start, active: () => frame !== 0 };
}

export function worldCaption(data: Loaded, picked: number, at: number, caption: string): string {
  const node = data.lineages.nodes[picked];
  if (!node || node.track.length === 0) return caption;
  const { found, sites } = sitesAt(node.track, at, data.lineages.stepMa);
  const count = found ? sites.length : 0;
  return (
    node.name +
    ' · ' +
    (count === 0 ? 'No recorded finds' : String(count) + (count === 1 ? ' site' : ' sites')) +
    ' in this 5 Myr interval. Gold dots mark sites across all ages. ' +
    caption
  );
}

function revealWorld(root: HTMLElement) {
  if (
    window.matchMedia('(max-width: 760px)').matches &&
    root.getBoundingClientRect().top > window.innerHeight * 0.36
  ) {
    root.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
}

function labelProjection(canvas: HTMLCanvasElement, next: boolean) {
  canvas.setAttribute(
    'aria-label',
    next
      ? 'Fossil globe. Drag sideways or use the left and right arrows to rotate. Home centres the selection.'
      : 'Fossil map. Pinch or use plus and minus to zoom. Drag or use arrow keys to pan. Home fits the map.',
  );
}
