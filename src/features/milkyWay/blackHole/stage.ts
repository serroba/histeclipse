/**
 * The close-up of a black hole left by a star: a page of its own over the Galaxy, flown into and
 * zoomed back out of as the nebulae are (`nebulae/journey.ts`). It opens on the star's orbit, or
 * beside the black hole where it is alone; one zoom goes all the way from one to the other.
 */

import type { BlackHole } from '../../../data/blackHoles';
import { calendarDate, historicalCalendar, type JulianDay } from '../../../time/julianDay';
import { formatDate } from '../../../time/format';
import { element } from '../../../ui/dom';
import { mountTermTips } from '../../../ui/terms';
import { animationLoop } from '../../../util/animationLoop';
import { journey, type Way } from '../../nebulae';
import { gradeChips } from '../gradeChips';
import { binaryLabels } from './binaryPanel';
import { chandraReplay } from './chandra';
import { liveClock } from './liveClock';
import { holeBody } from './parts';
import { holeRuler } from './ruler';
import { type Drawn, holeScene, type HoleScene, type Placed } from './scene';
import { holeSpace, type HoleSpace } from './space';
import { besideView, earthView, orbitView, streamView, type View } from './views';
import { companion, dimensions, passing, story } from './words';
import './stage.css';

export interface HoleVisit {
  readonly hole: BlackHole;
  /** The day shown, a Julian day. */
  readonly jd: number;
  readonly passage: (
    dialog: HTMLDialogElement,
    field: HTMLElement,
    position: () => Placed | null,
  ) => Way;
  /** Called once it has closed, however it closed. */
  readonly closed: () => void;
}

/** Seconds one turn takes when the star is set going. */
const TURN_SECONDS = 14;
/** The black hole is pointed at while its dark disc is narrower than this, CSS px. */
const TOO_SMALL = 16;

function button(label: string, run: () => void): HTMLButtonElement {
  const node = element('button', { type: 'button' }, label);
  node.addEventListener('click', run);
  return node;
}

function panel(space: HoleSpace): HTMLElement {
  return element(
    'section',
    { class: 'hole-panel' },
    element('h2', { tabindex: '-1', autofocus: '' }, space.hole.name),
    element('p', { class: 'hole-dimensions' }, dimensions(space)),
    ...[companion(space), ...story(space)].filter(Boolean).map((words) => element('p', {}, words)),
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
  const speed = passing(((orbit?.periodDays ?? 0) * 86_400) / TURN_SECONDS).join(': ');
  const fast = element('p', { class: 'hole-speed', hidden: '' }, speed);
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
    fast.hidden = !playing;
    if (playing) loop.start();
    else loop.stop();
  });
  say();
  return {
    node: element('div', { class: 'hole-clock' }, fast, play, reading),
    stop: () => {
      loop.stop();
    },
  };
}

/** The views to jump to, the one the camera is nearest marked. */
function jumps(space: HoleSpace, scene: () => HoleScene | undefined, away: () => number) {
  const follow = streamView(space);
  const whole = orbitView(space);
  const beside = besideView(space);
  const go = (view: View) => () => scene()?.go(view);
  const stream = follow && button(space.wind ? 'Stellar wind' : 'Gas stream', go(follow));
  const hole = button(space.outburst ? 'Launch' : follow ? 'Shadow' : 'The black hole', go(beside));
  const orbit =
    whole === null ? null : button(follow || space.outburst ? 'Orbit' : 'The orbit', go(whole));
  // Which way Earth lies means something only for an orbit placed in space.
  const earth =
    space.orbit?.known === 'whole'
      ? button('From Earth', () => scene()?.go(earthView(space, away())))
      : null;
  return {
    node: element(
      'nav',
      { 'aria-label': 'Views' },
      ...[stream, orbit, hole, earth].filter((each) => each !== null),
    ),
    mark({ away: now, follow = 0 }: View) {
      const near = whole === null || now < Math.sqrt(whole.away * beside.away);
      hole.setAttribute('aria-pressed', String(near));
      stream?.setAttribute('aria-pressed', String(!near && follow > 0.5));
      orbit?.setAttribute('aria-pressed', String(!near && follow <= 0.5));
      return near;
    },
  };
}

function header(
  space: HoleSpace,
  trip: ReturnType<typeof journey>,
  scene: () => HoleScene | undefined,
) {
  const focus =
    space.wind &&
    button('Focus the wind', () => {
      scene()?.focusWind(focus?.getAttribute('aria-pressed') !== 'true');
    });
  focus?.setAttribute('aria-pressed', 'false');

  return {
    node: element(
      'header',
      {},
      button('← Milky Way', () => {
        trip.leave();
      }),
      ...(focus ? [focus] : []),
    ),
    draw(now: Drawn, near: boolean) {
      if (focus) {
        focus.hidden = near || now.star?.shown !== true;
        focus.setAttribute('aria-pressed', String(now.focused));
      }
    },
  };
}

function firstView(space: HoleSpace): View {
  return (
    streamView(space) ??
    (space.outburst ? besideView(space) : orbitView(space)) ??
    besideView(space)
  );
}

/** The close-up as it stands over the Galaxy. */
export interface OpenHole {
  /** Close it at once, with no way out flown. */
  readonly close: () => void;
  /** Fly back out of it, as its own button and Escape do, and close. */
  readonly leave: () => void;
}

function waysOut(dialog: HTMLDialogElement, trip: ReturnType<typeof journey>): OpenHole {
  return {
    close: () => {
      if (dialog.open) dialog.close();
    },
    leave: () => {
      trip.leave();
    },
  };
}

/** Open it over the Galaxy, flying in from its ring. */
export function openHole({ hole, jd, passage, closed }: HoleVisit): OpenHole {
  const space = holeSpace(hole);
  const name = `${hole.name}, close up`;
  const dialog = element('dialog', { class: 'hole-stage', 'aria-label': name });
  const guide = space.stream || space.wind || space.outburst ? binaryLabels(space) : null;
  if (guide) dialog.classList.add('binary-stage');
  if (space.wind) dialog.classList.add('wind-stage');
  const field = element('div', { class: 'neb-field hole-field' });
  const ruler = holeRuler(space, field, (factor, how) => scene?.zoom(factor, how));
  const [star, dark] = [tag('Its star'), tag('The black hole')];
  let scene: HoleScene | undefined;
  let away = 0;
  let position: Placed | null = null;
  const views = jumps(
    space,
    () => scene,
    () => away,
  );
  const live =
    guide &&
    space.orbit &&
    liveClock(space.orbit.periodDays, (turns, watched) => scene?.turn(turns, watched));
  const time = live ?? clock(space, jd, (now) => scene?.time(now));
  function drawn(now: Drawn): void {
    position = now.hole;
    away = now.view.away;
    const near = views.mark(now.view);
    star.put(now.star, !guide, now.starPx);
    dark.put(now.hole, !guide && now.shadowPx < TOO_SMALL);
    ruler.say(away);
    live?.pace(now.speed);
    top.draw(now, near);
    guide?.draw(now, near);
  }
  const way = passage(dialog, field, () => position);
  const trip = journey(dialog, way, () => scene && { at: scene.pull, farthest: scene.farthest });
  const top = header(space, trip, () => scene);
  const replay = space.outburst && live && chandraReplay(dialog, top.node, live);
  dialog.append(
    field,
    star.node,
    dark.node,
    top.node,
    ruler.node,
    ...(guide ? [guide.node, guide.panel] : [panel(space)]),
    element('footer', {}, ...(space.orbit ? [time.node] : []), views.node),
    mountTermTips(dialog),
  );
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  dialog.addEventListener(
    'close',
    () => {
      replay?.stop();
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
    scene = holeScene(field, space, firstView(space), drawn);
    if (live) {
      scene.turn(0, 0);
      live.begin();
    } else scene.time(jd);
  } catch {
    ruler.node.hidden = true;
    field.textContent = 'The close-up needs WebGL, which did not start here.';
  }
  trip.arrive(Promise.resolve());
  return waysOut(dialog, trip);
}
