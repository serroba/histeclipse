import { element } from '../../../ui/dom';
import { term } from '../../../ui/terms';
import { briefDistance } from '../blackHoleFacts';
import { streamPeriod } from '../overflow';
import { gradeChips } from '../gradeChips';
import { lapSeconds } from './turning';
import { companion, dimensions, fallTime, often } from './words';
import { binaryEvidence } from './binaryEvidence';
import { holeBody } from './parts';
import type { HoleSpace } from './space';
import type { Drawn, Placed } from './scene';

const OVERFLOW = 'Roche lobe overflow';

function showCaption(caption: HTMLElement, words: string) {
  if (caption.textContent === words) return;
  const index = words.indexOf(OVERFLOW);
  if (index < 0) {
    caption.textContent = words;
    return;
  }
  const name = term(
    OVERFLOW,
    'The star fills its Roche lobe, the region where it can hold on to gas. Gas escapes at the inner Lagrange point (L1).',
  );
  caption.replaceChildren(words.slice(0, index), name, words.slice(index + OVERFLOW.length));
}

function binaryPanel(space: HoleSpace) {
  const { alias, lines } = space.stream?.evidence ?? {};
  const evidence = gradeChips(holeBody(space));
  evidence.addEventListener('click', () => {
    evidence.querySelector('.grade-note:not([hidden])')?.scrollIntoView({ block: 'nearest' });
  });
  const observations = binaryEvidence(space);
  const summary = element('summary', {}, observations ? 'Mass & size' : 'Mass, size and evidence');
  const details = element(
    'details',
    {},
    summary,
    element('p', {}, companion(space)),
    ...(space.outburst && space.stream
      ? [
          element(
            'p',
            {},
            'Astronomers called the 2018 outburst ASASSN-18ey in visible light and MAXI J1820+070 in X-rays. The stream shows Roche lobe overflow. The bright threads and the glow where they meet the disc are illustrative.',
          ),
        ]
      : []),
    ...(space.hole.suns.best === undefined
      ? [
          element(
            'p',
            {},
            'The model uses the middle of each mass range. The gas speeds and times are estimates.',
          ),
        ]
      : []),
    element(
      'p',
      {},
      'The horizon diameter assumes no spin. Light bends around the black hole, making the shadow look larger.',
    ),
    element(
      'p',
      {},
      space.outburst
        ? 'The launch repeats in slow motion. The clock follows the orbiting gas. The jets’ width, colours and speed here are illustrative. Switch to Chandra to see where the plasma was detected months later.'
        : space.wind
          ? 'The black hole probably spins fast. The model leaves that spin out. Astronomers agree the star blows a wind, but disagree about whether extra gas leaves the side facing the black hole. Try “Focus the wind” to see that possibility in amber.'
          : `Astronomers detected the hot spot from shifts in the light of ${lines ?? 'the gas'}. The model places it where the gas stream meets the disc. The colours and streaks are illustrative. Time slows as you zoom in, so you can follow the gas.`,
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
      alias ?? space.hole.name,
      ...(alias !== undefined ? [element('small', {}, space.hole.name)] : []),
    ),
    element('p', { class: 'hole-dimensions' }, dimensions(space)),
    observations ? element('div', { class: 'binary-evidence' }, details, observations) : details,
  );
  const reveal = () => {
    details.open = true;
    panel.scrollTop = 0;
    summary.focus({ preventScroll: true });
  };
  return { panel, reveal };
}

/** What each view shows, with how long it takes. */
function captions(space: HoleSpace) {
  const { orbit, disc, horizonKm } = space;
  const [inner, rim] = [disc?.inner ?? 0, disc?.outer ?? 0];
  return {
    stream: space.outburst
      ? `In ${OVERFLOW}, gas spills from the star’s stretched tip. In this model it takes about ${fallTime(space)} to reach the accretion disc.`
      : space.wind
        ? 'The blue supergiant blows gas in all directions. Its wind feeds the disc and bends both plasma jets.'
        : `Gas spills from the tip of the star and falls for about ${fallTime(space)}. Where it strikes the disc, a hot spot glows.`,
    orbit: space.wind
      ? 'The pair turns once every 5.6 days. Watch the jets bend away from the star as it moves.'
      : `One orbit takes ${streamPeriod(orbit?.periodDays ?? 0)}. The stream turns with the pair.`,
    disc(acrossKm: number) {
      const edge = acrossKm / 2 / horizonKm;
      const where = edge < rim ? 'Gas at the edge of this view' : 'Gas at the rim of the disc';
      return `${where} goes round the black hole ${often(lapSeconds(space, Math.min(edge, rim)))}. Zoom in to see the shadow at its centre.`;
    },
    shadow: `Light bends around the black hole: the glowing arch is the far side of the disc. The innermost gas goes round ${often(lapSeconds(space, inner))}.`,
  };
}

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
  const star = label(space.wind ? 'Blue supergiant' : 'Donor star', 'donor', reveal);
  const spot = space.stream && label(space.outburst ? 'Stream impact' : 'Hot spot', 'spot', reveal);
  const hole = label('Black hole', 'centre', reveal);
  const says = captions(space);
  function describe(now: Drawn, near: boolean, tracking: boolean) {
    const inDisc = now.star?.shown !== true && now.shadowPx < 24;
    if (space.outburst && tracking && !near) return says.stream;
    if (space.outburst && !inDisc)
      return near
        ? 'On 7 July 2018, during the outburst known as ASASSN-18ey, two plasma jets shot away from the disc. Chandra saw them four months later.'
        : 'The small star feeds the disc through Roche lobe overflow. During the 2018 outburst, jets carried plasma away above and below the disc.';
    return inDisc
      ? says.disc(now.across * space.horizonKm)
      : near
        ? says.shadow
        : now.focused
          ? 'Amber paths show a denser wind blowing towards the black hole. Astronomers disagree about this extra flow.'
          : tracking
            ? says.stream
            : says.orbit;
  }
  const caption = element('p', { class: 'binary-caption' });
  const node = element(
    'div',
    { class: 'binary-guide' },
    star.node,
    ...(spot ? [spot.node] : []),
    hole.node,
    caption,
  );
  return {
    node,
    panel,
    draw(now: Drawn, near: boolean) {
      const tracking = (now.view.follow ?? 0) > 0.5;
      const words = describe(now, near, tracking);
      showCaption(caption, words);
      const { star: at, hole: centre, spot: hit } = now;
      const clear = at !== null && Math.abs(at.x - centre.x) > Math.max(108, now.starPx * 1.7);
      const visible = !near && tracking && clear && at.shown;
      star.put(at, visible, -now.starPx - 12);
      if (space.wind) hole.node.classList.toggle('right', at !== null && centre.x < at.x);
      hole.put(
        centre,
        visible,
        -Math.max(14, now.starPx * Math.abs(Math.sin(now.view.up)) * (space.wind ? 1.15 : 2.65)),
      );
      spot?.put(hit, visible && hit !== null && Math.abs(at.x - hit.x) > now.starPx + 30, 14);
    },
  };
}
