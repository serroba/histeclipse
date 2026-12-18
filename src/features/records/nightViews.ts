import type { Sky } from '../../data/sky';
import { aberrate, apparentDirection, horizontal } from '../../sky/horizon';
import { dragLook, zoomLook } from '../../sky/look';
import { createSkyScene } from '../../sky/skyScene';
import type { SkyLook } from '../../state/viewState';
import type { TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import { babylonNight, nightFrame, type NightFrame } from './babylonNight';

export interface Pane {
  year: number;
  field: HTMLElement;
  root: HTMLElement;
  scene: ReturnType<typeof createSkyScene>;
  look: SkyLook;
  date: HTMLElement;
  reading: HTMLElement;
  status: HTMLElement;
  gap: HTMLElement;
  result: HTMLElement;
}
export function pane(year: number, catalogue: Sky, base: string, city = 'Babylon'): Pane {
  const field = element('div', {
    class: 'sky night-field',
    tabindex: '0',
    'aria-label':
      String(year) + ' BCE sky from ' + city + '. Drag or use arrow keys to look around.',
  });
  const date = element('strong');
  const reading = element('span');
  const status = element('strong');
  const gap = element('span');
  const result = element('div', { class: 'night-result' }, status, gap);
  const root = element(
    'section',
    { class: 'night-pane', 'data-year': String(year) },
    field,
    element('div', { class: 'night-caption' }, date, reading),
    result,
  );
  const look: SkyLook = { azimuth: 180, altitude: 45, fov: 36 };
  const scene = createSkyScene(field, {
    sky: catalogue,
    look,
    figures: 'none',
    moonTextureUrl: base + 'textures/moon-lroc-1k.jpg',
    pickFigure: () => undefined,
  });
  return { year, field, root, scene, look, date, reading, status, gap, result };
}

function target(frame: NightFrame, name: string) {
  const { horizon, velocity, planets } = frame.moment;
  const planet = planets.find((p) => p.name === name);
  if (!planet) return frame.moon;
  return { name, ...horizontal(apparentDirection(horizon, aberrate(planet.direction, velocity))) };
}

function aboveHorizon(frame: NightFrame): boolean {
  return frame.moon.altitude >= 0 && frame.star.altitude >= 0;
}

function compareLine(view: Pane, frame: NightFrame, frames: NightFrame[]): void {
  const up = aboveHorizon(frame);
  const closer = frames.every(aboveHorizon) && frames.some((other) => other.error > frame.error);
  view.result.dataset['fit'] = String(up && frame.fits);
  view.status.textContent = !up
    ? frame.moon.altitude < 0
      ? 'Moon below horizon'
      : 'Star below horizon'
    : frame.fits
      ? 'Fits the distance'
      : frame.along >= 0
        ? 'Wrong side of the star'
        : 'Too far west';
  view.gap.textContent = up
    ? frame.error.toFixed(2) + '° from target' + (closer ? ' · Closer' : '')
    : 'Cannot compare';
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
  view.scene.setMarks(
    [frame.moon, frame.star].filter((mark) => mark.altitude >= 0),
    frame.guide,
  );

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

export function linkInput(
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
      zoom(12);
      follow(tap.body.charAt(0).toUpperCase() + tap.body.slice(1));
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

function selectNights(views: Pane[], sky: TabletSky, year: string, eighth: boolean) {
  const active = [];
  for (const view of views) {
    const visible = year === 'both' || year === String(view.year);
    view.root.hidden = !visible;
    view.scene.setVisible(visible);
    if (!visible) continue;
    const night = babylonNight(sky, view.year, eighth);
    view.date.textContent = night.date;
    active.push({ view, night });
  }
  return active;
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
  let active: ReturnType<typeof selectNights> = [];
  let fov = 36;
  let cursor = 90;
  function draw(minutes: number): void {
    cursor = minutes;
    const frames = active.map(({ night }) => nightFrame(sky, context.ephemerides, night, minutes));
    active.forEach(({ view }, index) => {
      const frame = frames[index];
      if (!frame) return;
      renderPane(view, frame, track.value, fov);
      compareLine(view, frame, frames);
    });
  }
  function point(look: SkyLook): void {
    if (track.value) {
      track.value = '';
      draw(cursor);
    }
    fov = look.fov;
    for (const { view } of active) {
      view.look = look;
      view.scene.setLook(look);
    }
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
      active = selectNights(views, sky, year, eighth);
      fov = year === 'both' || (eighth ? year === '588' : year === '568') ? 36 : 12;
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
