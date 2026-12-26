/**
 * The close-up of a black hole left by a star: a page of its own over the Galaxy, flown into and
 * zoomed back out of as the nebulae are (`nebulae/journey.ts`). It opens on the star's orbit, or
 * beside the black hole where it is alone; one zoom goes all the way from one to the other.
 */

import type { BlackHole } from '../../../data/blackHoles';
import { calendarDate, historicalCalendar, type JulianDay } from '../../../time/julianDay';
import { formatDate } from '../../../time/format';
import { element } from '../../../ui/dom';
import { animationLoop } from '../../../util/animationLoop';
import { journey, type Passage } from '../../nebulae';
import { gradeChips } from '../gradeChips';
import { holeBody } from './parts';
import { type Drawn, holeScene, type HoleScene, type Placed } from './scene';
import { holeSpace, type HoleSpace } from './space';
import { besideView, earthView, orbitView, type View } from './views';
import { long, story } from './words';
import './stage.css';

export interface HoleVisit {
  readonly hole: BlackHole;
  /** The day shown, a Julian day. */
  readonly jd: number;
  readonly passage: Passage;
  /** Called once it has closed, however it closed. */
  readonly closed: () => void;
}

/** Seconds one turn takes when the star is set going. */
const TURN_SECONDS = 14;
/** How much nearer a tap on + goes: the way in is two million times for a typical one. */
const STEP = 3;
/** The black hole is pointed at while its dark disc is narrower than this, CSS px. */
const TOO_SMALL = 16;

function button(label: string, run: () => void, said?: string): HTMLButtonElement {
  const node = element(
    'button',
    { type: 'button', ...(said === undefined ? {} : { 'aria-label': said }) },
    label,
  );
  node.addEventListener('click', run);
  return node;
}

function panel(space: HoleSpace): HTMLElement {
  return element(
    'section',
    { class: 'hole-panel' },
    element('h2', { tabindex: '-1', autofocus: '' }, space.hole.name),
    ...story(space).map((words) => element('p', {}, words)),
    gradeChips(holeBody(space)),
  );
}

/** A name beside something in the view, pointing at it. */
function tag(name: string) {
  const node = element('span', { class: 'hole-tag', hidden: '' }, name);
  return {
    node,
    put(at: Placed | null, shown: boolean, clear = 0) {
      node.hidden = at === null || !at.shown || !shown;
      if (at !== null)
        node.style.transform = `translate(${String(at.x + clear)}px, ${String(at.y)}px)`;
    },
  };
}

/** The star set going round, with the day it is at. */
function clock(space: HoleSpace, start: number, moved: (jd: number) => void) {
  const { orbit } = space;
  let jd = start;
  let playing = false;
  const reading = element('output', { class: 'hole-day' });
  const say = () => {
    const day = jd as JulianDay;
    reading.textContent = formatDate({
      date: calendarDate(day, historicalCalendar(day)),
      minuteOfDay: 0,
    });
  };
  const loop = animationLoop((seconds) => {
    jd += (Math.min(seconds, 0.2) / TURN_SECONDS) * (orbit?.periodDays ?? 0);
    say();
    moved(jd);
  });
  const play = button('Set it going', () => {
    playing = !playing;
    play.textContent = playing ? 'Pause' : 'Set it going';
    if (playing) loop.start();
    else loop.stop();
  });
  say();
  return {
    node: element('div', { class: 'hole-clock' }, play, reading),
    stop: () => {
      loop.stop();
    },
  };
}

/** The views to jump to, the one the camera is nearest marked. */
function jumps(space: HoleSpace, scene: () => HoleScene | undefined, away: () => number) {
  const whole = orbitView(space);
  const beside = besideView(space);
  const go = (view: View) => () => scene()?.go(view);
  const hole = button('The black hole', go(beside));
  const orbit = whole === null ? null : button('The orbit', go(whole));
  // Which way Earth lies means something only for an orbit placed in space.
  const earth =
    space.orbit?.known === 'whole'
      ? button('From Earth', () => scene()?.go(earthView(space, away())))
      : null;
  return {
    node: element(
      'nav',
      { 'aria-label': 'Views' },
      ...[orbit, hole, earth].filter((each) => each !== null),
    ),
    mark(now: number) {
      const near = whole === null || now < Math.sqrt(whole.away * beside.away);
      hole.setAttribute('aria-pressed', String(near));
      orbit?.setAttribute('aria-pressed', String(!near));
    },
  };
}

/** Open it; the function given back closes it at once, with no way out flown. */
export function openHole({ hole, jd, passage, closed }: HoleVisit): () => void {
  const space = holeSpace(hole);
  const name = `${hole.name}, close up`;
  const dialog = element('dialog', { class: 'hole-stage', 'aria-label': name });
  const field = element('div', { class: 'neb-field hole-field' });
  const scale = element('p', { class: 'hole-scale', 'data-testid': 'hole-scale' });
  const [star, dark] = [tag('Its star'), tag('The black hole')];
  let scene: HoleScene | undefined;
  let away = 0;

  const views = jumps(
    space,
    () => scene,
    () => away,
  );
  const time = clock(space, jd, (now) => scene?.time(now));
  function drawn(now: Drawn): void {
    away = now.view.away;
    star.put(now.star, true, now.starPx);
    dark.put(now.hole, now.shadowPx < TOO_SMALL);
    scale.textContent = `Across this view: ${long(now.across * space.horizonKm)}`;
    views.mark(away);
  }
  const trip = journey(dialog, passage(dialog, field), () => {
    const shown = scene;
    return shown && { at: shown.pull, farthest: shown.farthest };
  });
  dialog.append(
    field,
    star.node,
    dark.node,
    element(
      'header',
      {},
      button('← Milky Way', () => {
        trip.leave();
      }),
      scale,
    ),
    panel(space),
    element(
      'footer',
      {},
      ...(space.orbit === null ? [] : [time.node]),
      element(
        'div',
        { class: 'hole-zoom' },
        button('−', () => scene?.zoom(1 / STEP), 'Zoom out'),
        button('+', () => scene?.zoom(STEP), 'Zoom in'),
      ),
      views.node,
    ),
  );
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  dialog.addEventListener(
    'close',
    () => {
      time.stop();
      scene?.dispose();
      scene = undefined;
      dialog.remove();
      closed();
    },
    { once: true },
  );
  document.body.append(dialog);
  dialog.showModal();
  try {
    scene = holeScene(field, space, orbitView(space) ?? besideView(space), drawn);
    scene.time(jd);
  } catch {
    field.textContent = 'The close-up needs WebGL, which did not start here.';
  }
  trip.arrive(Promise.resolve());
  return () => {
    if (dialog.open) dialog.close();
  };
}
