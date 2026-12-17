import type { Sky } from '../../data/sky';
import { aberrate, apparentDirection, horizontal } from '../../sky/horizon';
import { dragLook, zoomLook } from '../../sky/look';
import { createSkyScene } from '../../sky/skyScene';
import type { SkyLook } from '../../state/viewState';
import type { TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import { babylonNight, nightFrame, type NightFrame } from './babylonNight';

function pane(year: number, catalogue: Sky, base: string) {
  const field = element('div', {
    class: 'sky night-field',
    tabindex: '0',
    'aria-label': String(year) + ' BCE sky from Babylon. Drag or use arrow keys to look around.',
  });
  const date = element('strong');
  const reading = element('span');
  const root = element(
    'section',
    { class: 'night-pane', 'data-year': String(year) },
    field,
    element('div', { class: 'night-caption' }, date, reading),
  );
  const look: SkyLook = { azimuth: 180, altitude: 45, fov: 36 };
  const scene = createSkyScene(field, {
    sky: catalogue,
    look,
    figures: 'none',
    moonTextureUrl: base + 'textures/moon-lroc-1k.jpg',
    pickFigure: () => undefined,
  });
  return { year, field, root, scene, look, date, reading };
}
type Pane = ReturnType<typeof pane>;

function target(frame: NightFrame, name: string) {
  const { horizon, velocity, planets } = frame.moment;
  const planet = planets.find((p) => p.name === name);
  if (!planet) return frame.moon;
  return { name, ...horizontal(apparentDirection(horizon, aberrate(planet.direction, velocity))) };
}

function renderPane(view: Pane, frame: NightFrame, track: string, fov: number): void {
  const body = target(frame, track);
  if (track) {
    view.look = {
      azimuth: body.azimuth,
      altitude: Math.max(body.altitude, Math.min(3, fov / 4)),
      fov,
    };
    view.scene.setLook(view.look);
  }
  view.scene.setMoment(frame.moment);
  view.scene.setMarks([frame.moon, frame.star].filter((mark) => mark.altitude >= 0));
  if (body.altitude < 0) view.reading.textContent = body.name + ' below horizon';
  else if (body === frame.moon)
    view.reading.textContent =
      'Moon ' +
      Math.abs(frame.along).toFixed(2) +
      '° ' +
      (frame.along < 0 ? 'west' : 'east') +
      ' of β Virginis';
  else view.reading.textContent = body.name + ' · ' + body.altitude.toFixed(1) + '° above horizon';
}

function linkInput(
  view: Pane,
  point: (look: SkyLook) => void,
  zoom: (fov: number) => void,
  follow: (name: string) => void,
): void {
  view.scene.onLookChange((next) => {
    const moved =
      Math.abs(view.look.azimuth - next.azimuth) > 0.1 ||
      Math.abs(view.look.altitude - next.altitude) > 0.1;
    if (moved) point(next);
    else zoom(next.fov);
  });
  view.scene.onTap((tap) => {
    if (!tap) return;
    if (tap.body === 'sun') point({ azimuth: tap.azimuth, altitude: tap.altitude, fov: 12 });
    else {
      follow(tap.body.charAt(0).toUpperCase() + tap.body.slice(1));
      zoom(12);
    }
  });
  view.field.addEventListener('keydown', (event) => {
    const across = Number(event.key === 'ArrowLeft') - Number(event.key === 'ArrowRight');
    const up = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown');
    if (!across && !up) return;
    event.preventDefault();
    point(dragLook(view.look, across * 50, up * 50, 500));
  });
}

interface NightViews {
  draw(minutes: number): void;
  change(year: string, eighth: boolean): number;
  wide(): void;
  zoom(factor: number): void;
  focus(): void;
  close(): void;
}

/** One time offset for both skies. Free viewing shares a horizon direction.
 * Tracking keeps the chosen body centred separately at the same magnification. */
export function nightViews(
  context: PartContext,
  sky: TabletSky,
  catalogue: Sky,
  container: HTMLElement,
  track: HTMLSelectElement,
): NightViews {
  const views = [pane(588, catalogue, context.base), pane(568, catalogue, context.base)];
  container.append(...views.map((v) => v.root));
  let active: { view: Pane; night: ReturnType<typeof babylonNight> }[] = [];
  let fov = 36;
  let cursor = 90;
  function draw(minutes: number): void {
    cursor = minutes;
    for (const { view, night } of active) {
      const frame = nightFrame(sky, context.ephemerides, night, minutes);
      renderPane(view, frame, track.value, fov);
    }
  }
  function point(look: SkyLook): void {
    const wasTracking = track.value;
    track.value = '';
    fov = look.fov;
    for (const { view } of active) {
      view.look = look;
      view.scene.setLook(look);
    }
    if (wasTracking) draw(cursor);
  }
  function zoom(value: number): void {
    fov = value;
    for (const { view } of active) {
      view.look = { ...view.look, fov };
      view.scene.setLook(view.look);
    }
  }
  function follow(name: string): void {
    track.value = name;
    if (name) draw(cursor);
  }
  for (const view of views) linkInput(view, point, zoom, follow);
  track.addEventListener('change', () => {
    if (track.value) follow(track.value);
    else if (active[0]) point(active[0].view.look);
  });
  return {
    draw,
    change(year: string, eighth: boolean) {
      active = [];
      for (const view of views) {
        const visible = year === 'both' || year === String(view.year);
        view.root.hidden = !visible;
        view.scene.setVisible(visible);
        if (!visible) continue;
        const night = babylonNight(sky, view.year, eighth);
        view.date.textContent = night.date;
        active.push({ view, night });
      }
      fov = !eighth && year !== '588' ? 36 : 12;
      track.value = 'Moon';
      return Math.min(...active.map((a) => a.night.duration));
    },
    wide() {
      point({ azimuth: 240, altitude: 30, fov: 90 });
    },
    zoom(factor: number) {
      const first = active[0];
      if (first) zoom(zoomLook(first.view.look, factor).fov);
    },
    focus: () => active[0]?.view.field.focus(),
    close() {
      for (const view of views) {
        view.scene.setVisible(false);
        view.scene.setMarks([]);
      }
      active = [];
    },
  };
}
