import { element } from '../../../ui/dom';
import { animationLoop } from '../../../util/animationLoop';
import { briefDistance } from '../blackHoleFacts';
import { gradeChips } from '../gradeChips';
import { companion, dimensions } from './words';
import { holeBody } from './parts';
import type { HoleSpace } from './space';
import type { Drawn, Placed } from './scene';

function binaryPanel(space: HoleSpace) {
  const evidence = gradeChips(holeBody(space));
  evidence.addEventListener('click', () => {
    evidence.querySelector('.grade-note:not([hidden])')?.scrollIntoView({ block: 'nearest' });
  });
  const summary = element('summary', {}, 'Mass, size and evidence');
  const details = element(
    'details',
    {},
    summary,
    element('p', {}, companion(space)),
    element(
      'p',
      {},
      'The horizon diameter assumes no spin. Light bends around the black hole, making the shadow look larger.',
    ),
    element(
      'p',
      {},
      'Astronomers detected the hot spot from shifts in the light of hydrogen. The stream and the star’s shape are modelled. The colours and streaks are illustrative, but the streaks move at the speeds the model gives the gas.',
    ),
    evidence,
  );
  const panel = element(
    'section',
    { class: 'hole-panel binary-panel' },
    element(
      'p',
      { class: 'binary-location' },
      `${space.hole.constellation}  ·  ${briefDistance(space.hole)}`,
    ),
    element(
      'h2',
      { tabindex: '-1', autofocus: '' },
      'A0620−00',
      element('small', {}, space.hole.name),
    ),
    element('p', { class: 'hole-dimensions' }, dimensions(space)),
    details,
  );
  const reveal = () => {
    details.open = true;
    panel.scrollTop = 0;
    summary.focus({ preventScroll: true });
  };
  return { panel, reveal };
}

const captions = {
  stream: 'Gas spills from the tip of the star. Where it strikes the disc, a hot spot glows.',
  orbit: 'One orbit takes 7 hours 45 minutes. The stream turns with the pair.',
  disc: 'The gas circles the black hole in a disc. Zoom in to see the shadow at its centre.',
  shadow:
    'Light bends around the black hole. The glowing arch is the far side of the disc, seen over the shadow.',
};

function label(words: string, kind: string, reveal: () => void) {
  const node = element(
    'button',
    { type: 'button', class: 'binary-label ' + kind, hidden: '' },
    words,
  );
  node.onclick = reveal;
  return {
    node,
    put(place: Placed | null, visible: boolean, offset: number) {
      node.hidden = !visible || place?.shown !== true;
      if (!node.hidden && place) {
        node.style.left = String(place.x) + 'px';
        node.style.top = String(place.y + offset) + 'px';
      }
    },
  };
}

export function binaryLabels(space: HoleSpace): {
  node: HTMLElement;
  panel: HTMLElement;
  draw: (now: Drawn, near: boolean) => void;
} {
  const { panel, reveal } = binaryPanel(space);
  const star = label('Donor star', 'donor', reveal);
  const spot = label('Hot spot', 'spot', reveal);
  const hole = label('Black hole', 'centre', reveal);
  const caption = element('p', { class: 'binary-caption' }, captions.stream);
  const node = element('div', { class: 'binary-guide' }, star.node, spot.node, hole.node, caption);
  return {
    node,
    panel,
    draw(now: Drawn, near: boolean) {
      const tracking = (now.view.follow ?? 0) > 0.5;
      const inDisc = now.star?.shown !== true && now.shadowPx < 24;
      const words = inDisc
        ? captions.disc
        : near
          ? captions.shadow
          : tracking
            ? captions.stream
            : captions.orbit;
      if (caption.textContent !== words) caption.textContent = words;
      const { star: at, hole: centre, spot: hit } = now;
      const clear = at !== null && Math.abs(at.x - centre.x) > Math.max(108, now.starPx * 1.7);
      const visible = !near && tracking && clear && at.shown;
      star.put(at, visible, -now.starPx - 12);
      hole.put(centre, visible, -Math.max(14, now.starPx * Math.abs(Math.sin(now.view.up)) * 2.65));
      spot.put(hit, visible && hit !== null && Math.abs(at.x - hit.x) > now.starPx + 30, 14);
    },
  };
}

/** Elapsed orbital time in the model. There is no observed phase for the viewer's date. */
export function binaryClock(
  days: number,
  start: number,
  moved: (jd: number) => void,
): { node: HTMLElement; begin: () => void; stop: () => void } {
  const minutes = Math.round(days * 1440);
  const stamp = (m: number) => String(Math.floor(m / 60)) + ':' + String(m % 60).padStart(2, '0');
  let turns = 0;
  const readout = element('span', { class: 'hole-day', title: 'Hours and minutes into one orbit' });
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: String(minutes),
    step: '1',
    'aria-label': 'Minutes into the orbit',
  });
  function draw(minute = Math.round((turns % 1) * minutes)) {
    readout.textContent = stamp(minute) + ' / ' + stamp(minutes);
    slider.value = String(minute);
    slider.setAttribute('aria-valuetext', String(minute) + ' minutes');
    moved(start + turns * days);
  }
  const loop = animationLoop((seconds) => {
    turns += Math.min(seconds, 0.2) / 30;
    draw();
  }, 1 / 40);
  const play = element('button', { type: 'button' });
  let running = false;
  function set(active: boolean) {
    running = active;
    play.textContent = running ? 'Pause' : 'Play';
    if (running) loop.start();
    else loop.stop();
  }
  play.onclick = () => {
    set(!running);
  };
  slider.oninput = () => {
    set(false);
    turns = Number(slider.value) / minutes;
    draw(Number(slider.value));
  };
  draw();
  set(false);
  return {
    node: element('div', { class: 'hole-clock' }, play, slider, readout),
    begin: () => {
      set(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    },
    stop: () => {
      loop.stop();
    },
  };
}
