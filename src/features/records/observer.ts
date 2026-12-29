/** A seat in the application's own sky. Only the marker and the illustrative
 * foreground belong to this view. The app still owns the camera, clock and sky. */
import { aberrate, apparentDirection, horizontal } from '../../sky/horizon';
import { compassPoint, dragLook, lookBetween, zoomLook } from '../../sky/look';
import type { SkyScene } from '../../sky/skyScene';
import type { SkyLook } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import { action } from './guide';
import {
  fromGround,
  observerProjection,
  type ObserverBounds,
  type ObserverProjection,
} from './observerProjection';
import { createSkyline } from './observerSkyline';
import type { StudyFrame } from './studyCase';
import './observer.css';

interface Parts {
  context: Pick<PartContext, 'store'>;
  sky: Pick<SkyScene, 'setInsets' | 'setMarks' | 'setMoment'> & { container: HTMLElement };
  hud: HTMLElement;
  bottom: HTMLElement;
  bar: HTMLElement;
}

interface Observer {
  show(frame: StudyFrame | null, follow?: string): void;
  aim(frame: StudyFrame, look: SkyLook): SkyLook;
  dispose(): void;
}

/** The initial look is chosen before the observer controls have been measured. */
export function horizonLook(frame: StudyFrame): SkyLook {
  return fromGround(frame.moon, {
    width: window.innerWidth,
    height: window.innerHeight,
    top: window.innerHeight <= 520 ? 70 : 155,
    bottom: window.innerWidth <= 740 ? 275 : 205,
  });
}

function bounds({ hud, bottom, sky }: Parts): ObserverBounds {
  return {
    width: sky.container.clientWidth,
    height: sky.container.clientHeight,
    top: hud.getBoundingClientRect().bottom + 6,
    bottom: bottom.getBoundingClientRect().height,
  };
}

function magnified(frame: StudyFrame): SkyLook {
  return { azimuth: frame.moon.azimuth, altitude: frame.moon.altitude, fov: 1.4 };
}

export function observerTarget(frame: StudyFrame, name: string): StudyFrame['moon'] | null {
  if (!name) return null;
  if (name === 'Moon') return frame.moon;
  if (frame.reference?.name === name) return frame.reference;
  const { planets, horizon, velocity } = frame.moment;
  const planet = planets.find((p) => p.name === name);
  return planet
    ? horizontal(apparentDirection(horizon, aberrate(planet.direction, velocity)))
    : null;
}

export function followLook(frame: StudyFrame, name: string): SkyLook | null {
  const target = observerTarget(frame, name);
  return target
    ? { azimuth: target.azimuth, altitude: Math.max(target.altitude, 3), fov: 32 }
    : null;
}

function tracking() {
  const menu = element('select', { class: 'observer-follow', 'aria-label': 'Follow a body' });
  let options = '';
  function update(frame: StudyFrame) {
    menu.hidden = !frame.reference;
    if (!frame.reference) {
      menu.value = '';
      return;
    }
    const names = ['Moon', frame.reference.name, ...frame.moment.planets.map((p) => p.name)];
    const key = names.join('/');
    if (key === options) return;
    const previous = menu.value;
    menu.replaceChildren(
      element('option', { value: '' }, 'Free look'),
      ...names.map((name) => element('option', { value: name }, name)),
    );
    if (names.includes(previous)) menu.value = previous;
    options = key;
  }
  return { menu, update };
}

function camera(parts: Parts, current: () => StudyFrame | null) {
  let following = false,
    animation = 0;
  const track = tracking();
  const { menu } = track;
  const { store } = parts.context;
  const { container } = parts.sky;
  function release() {
    cancelAnimationFrame(animation);
    animation = 0;
    following = false;
    menu.value = '';
  }
  function interrupt() {
    release();
    const state = store.get();
    if (state.investigation?.follow !== undefined)
      store.set({ ...state, investigation: { ...state.investigation, follow: undefined } });
  }
  function move(close: boolean) {
    interrupt();
    following = close;
    const from = store.get().look;
    const start = performance.now();
    const immediate = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function step(now: number) {
      const frame = current();
      if (!frame) return;
      const t = immediate ? 1 : Math.min(1, Math.max(0, (now - start) / 1150));
      const target = close ? magnified(frame) : fromGround(frame.moon, bounds(parts), 'horizon');
      const look = lookBetween(from, target, t * t * (3 - 2 * t));
      animation = t < 1 ? requestAnimationFrame(step) : 0;
      store.set((s) => ({ ...s, look }));
    }
    step(start);
  }
  function aim(frame: StudyFrame, look: SkyLook) {
    const target = followLook(frame, menu.value);
    if (target) return target;
    if (frame.moon.altitude < 0 && following) {
      release();
      return horizonLook(frame);
    }
    return following && !animation ? magnified(frame) : look;
  }
  menu.addEventListener('change', () => {
    const choice = menu.value;
    release();
    menu.value = choice;
    const frame = current();
    if (!frame) return;
    store.set((s) => ({
      ...s,
      look: aim(frame, s.look),
      investigation: s.investigation ? { ...s.investigation, follow: choice || undefined } : null,
    }));
  });
  // The native sky owns pan and zoom. Interrupt any automatic tracking before it moves.
  container.addEventListener('pointerdown', interrupt);
  container.addEventListener('wheel', interrupt);
  function dispose() {
    release();
    container.removeEventListener('pointerdown', interrupt);
    container.removeEventListener('wheel', interrupt);
  }
  return { move, aim, release, interrupt, dispose, track };
}

function controls({ bar, hud }: Parts, { move, track }: ReturnType<typeof camera>) {
  const city = element('strong', { class: 'observer-location' });
  const question = element('span', { class: 'observer-question' });
  const heading = element('div', { class: 'observer-heading', hidden: '' }, city, question);
  const horizon = action('Horizon', () => {
    move(false);
  });
  const zoom = action('Magnify Moon', () => {
    move(true);
  });
  const status = element('span', { class: 'observer-status' });
  const direction = element('span', { class: 'observer-direction' });
  const buttons = element(
    'div',
    { class: 'observer-controls', hidden: '' },
    horizon,
    zoom,
    track.menu,
    status,
    direction,
  );
  hud.append(heading);
  bar.append(buttons);

  function show(frame: StudyFrame | null) {
    hud.parentElement?.classList.toggle('at-observer', !!frame);
    buttons.hidden = heading.hidden = !frame;
    if (!frame) return;
    city.textContent = [frame.city, frame.date, frame.time + ' local'].join(' · ');
    question.textContent = frame.question;
    zoom.disabled = frame.moon.altitude < 0;
    track.update(frame);
    status.textContent =
      frame.overlay === false
        ? 'Tablet overlay off'
        : [frame.phase, frame.detail].filter(Boolean).join(' · ');
  }
  function orient(frame: StudyFrame, look: ObserverProjection) {
    const name = track.menu.value;
    const target = observerTarget(frame, name);
    if (target) {
      const altitude =
        target.altitude < 0 ? 'below horizon' : String(Math.round(target.altitude)) + '° high';
      direction.textContent = 'Following ' + name + ' · ' + altitude + ' · Drag to look around.';
    } else
      direction.textContent =
        look.fov < 12
          ? 'Magnified view · Horizon returns you to the rooftop.'
          : 'Facing ' + compassPoint(look.azimuth) + ' · Drag to look around or press Play.';
    zoom.setAttribute('aria-pressed', String(look.fov < 12));
    horizon.setAttribute('aria-pressed', String(!target && look.fov >= 12 && skylineVisible(look)));
  }
  function dispose() {
    heading.remove();
    buttons.remove();
  }
  return { show, orient, dispose };
}

// The roofs are up to about seven degrees high. On a phone the controls
// can cover them entirely when observing almost overhead.
function skylineVisible(view: ObserverProjection): boolean {
  const roof = view.xy(view.azimuth, 7);
  return !!roof && roof[1] < view.height - view.bottom;
}

function point(marker: HTMLButtonElement, frame: StudyFrame, view: ObserverProjection) {
  const { width, height, top, bottom, fov } = view;
  const { azimuth, altitude } = frame.moon;
  const p = view.xy(azimuth, altitude);
  marker.hidden = true;
  if (!p || altitude < 0 || fov < 13 || frame.overlay === false) return;
  const [x, y] = p;
  if (x < 16 || x > width - 16 || y < top + 4 || y > height - bottom - 12) return;
  marker.hidden = false;
  marker.style.left = String(x) + 'px';
  marker.style.top = String(y) + 'px';
  marker.classList.toggle('label-left', x > width * 0.64 || (frame.marks.length > 0 && x > 120));
  marker.replaceChildren(element('span', {}, 'Moon · ' + String(Math.round(altitude)) + '°'));
}

function keyboard(parts: Parts, lens: ReturnType<typeof camera>, e: KeyboardEvent) {
  const { store } = parts.context;
  const look = store.get().look;
  const dx = Number(e.key === 'ArrowLeft') - Number(e.key === 'ArrowRight');
  const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown');
  if (e.key === 'Home') lens.move(false);
  else {
    const scale = e.key === '+' ? 2 / 3 : e.key === '-' ? 1.5 : 0;
    if (!dx && !dy && !scale) return;
    lens.interrupt();
    const next = scale ? zoomLook(look, scale) : dragLook(look, dx, dy, 8);
    store.set((s) => ({ ...s, look: next }));
  }
  e.preventDefault();
  e.stopPropagation();
}

function foreground(parts: Parts, lens: ReturnType<typeof camera>) {
  const { sky } = parts;
  const marker = action('Moon', () => {
    lens.move(true);
  });
  marker.className = 'observer-marker';
  marker.setAttribute('aria-label', 'Magnify the Moon');
  const legend = element('span', { class: 'observer-legend' }, 'Illustrative skyline');
  const landscape = createSkyline();
  const overlay = element(
    'div',
    {
      class: 'observer-foreground',
      hidden: '',
      tabindex: '0',
      role: 'group',
      'aria-label': 'Use arrow keys to look around, + and − to zoom or Home for the horizon.',
    },
    landscape.canvas,
    marker,
    legend,
  );
  overlay.addEventListener('keydown', (event) => {
    keyboard(parts, lens, event);
  });
  function draw(frame: StudyFrame, view: ObserverProjection) {
    if (sky.container.lastElementChild !== overlay) sky.container.append(overlay);
    overlay.hidden = false;
    point(marker, frame, view);
    // An imagined roof cannot be evidence against a sighting. Remove the foreground
    // near a setting target or reference, leaving the real sky horizon underneath.
    const target = observerTarget(frame, lens.track.menu.value);
    const lowest = Math.min(
      target?.altitude ?? 90,
      frame.moon.altitude,
      ...frame.marks.map((m) => m.altitude),
    );
    const show = view.fov >= 15 && view.altitude <= 52 && lowest >= 9 && skylineVisible(view);
    legend.hidden = landscape.canvas.hidden = !show;
    if (show) {
      legend.style.bottom = String(view.bottom + 8) + 'px';
      landscape.paint(frame.city, view);
    }
    sky.setMarks(
      frame.marks.filter((m) => m.name !== 'Moon' && m.altitude >= 0),
      frame.guide,
    );
  }
  return { draw, overlay };
}

export function createObserver(parts: Parts): Observer {
  let current: StudyFrame | null = null;
  const { sky, hud, bottom } = parts;
  const lens = camera(parts, () => current);
  const labels = controls(parts, lens);
  const scene = foreground(parts, lens);
  function refresh() {
    if (!current) return;
    const area = bounds(parts);
    if (!area.width || !area.height) return;
    sky.setInsets(area.top, area.bottom);
    sky.setMoment(current.moment);
    const view = observerProjection(area, parts.context.store.get().look);
    labels.orient(current, view);
    scene.draw(current, view);
  }
  lens.track.menu.addEventListener('change', refresh);
  // The first visit loads the WebGL scene asynchronously. Wait for the native
  // sky to finish framing it before restoring any tablet marks.
  const ready = new MutationObserver(refresh);
  ready.observe(sky.container, { attributes: true, attributeFilter: ['data-look'] });
  const resize = new ResizeObserver(refresh);
  for (const node of [sky.container, hud, bottom]) resize.observe(node);
  function show(frame: StudyFrame | null, follow?: string) {
    if (!current && !frame) return;
    if (current && frame && current.year !== frame.year) lens.release();
    current = frame;
    labels.show(frame);
    if (frame) {
      if (follow !== undefined && lens.track.menu.value !== follow) {
        lens.release();
        lens.track.menu.value = follow;
      }
      refresh();
    } else {
      lens.release();
      scene.overlay.remove();
      sky.setMarks([]);
    }
  }
  function dispose() {
    show(null);
    ready.disconnect();
    resize.disconnect();
    lens.track.menu.removeEventListener('change', refresh);
    lens.dispose();
    labels.dispose();
    scene.overlay.remove();
  }
  return { show, aim: lens.aim, dispose };
}
