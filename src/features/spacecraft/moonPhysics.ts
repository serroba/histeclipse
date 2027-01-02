import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { exposure, flight, separation, shadow, twist } from './moonPhysicsModels';
import './moonPhysics.css';

type Dial = [label: string, min: number, max: number, step: number, initial: number, unit: string];
interface Experiment {
  question: string;
  controls: [Dial, Dial?];
  draw: (view: SVGSVGElement, a: number, b: number) => string;
  basis: string;
}

const blue = '#87d7ff';
const gold = '#ffd481';

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number>,
) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function label(x: number, y: number, words: string, fill = blue) {
  const text = svg('text', { x, y, fill, 'font-size': 12 });
  text.textContent = words;
  return text;
}

function scene(view: SVGSVGElement, stops: number) {
  const white = (light: number) => {
    const level = Math.round(255 * Math.sqrt(exposure(stops, light)));
    return 'rgb(' + [level, level, level].join(',') + ')';
  };
  const stars = [
    [38, 25],
    [109, 35],
    [241, 14],
    [147, 13],
    [281, 30],
    [85, 14],
    [204, 31],
    [167, 27],
  ] as const;
  let count = 0;
  stars.forEach(([cx, cy], i) => {
    const strength = 0.001 / 2 ** i;
    if (exposure(stops, strength) > 0) count++;
    view.append(svg('circle', { cx, cy, r: 1.8, fill: white(strength) }));
  });
  view.append(
    svg('path', {
      d: 'M0 57L23 53 58 39 86 48 109 47 149 55 182 44 203 46 241 35 300 51V84H0Z',
      fill: white(0.18),
    }),
    svg('path', { d: 'M0 60Q80 53 145 62T300 54V84H0Z', fill: white(0.54) }),
    svg('ellipse', { cx: 90, cy: 70, rx: 32, ry: 6, fill: white(0.085) }),
    svg('ellipse', { cx: 96, cy: 71, rx: 24, ry: 5, fill: white(0.28) }),
    svg('ellipse', { cx: 246, cy: 63, rx: 12, ry: 3, fill: white(0.13) }),
  );
  const terrain = exposure(stops, 0.085) === 1 ? 'Terrain washed out' : 'Terrain detail visible';
  return String(count) + ' of 8 stars visible. ' + terrain + '.';
}

function shadows(view: SVGSVGElement, slope: number, offset: number) {
  const left = shadow(-1, offset, 0);
  const right = shadow(1, offset, slope);
  view.append(svg('rect', { x: 0, y: 10, width: 300, height: 74, fill: '#6e7d8c' }));
  for (const { foot, top, tip } of [left, right]) {
    view.append(
      svg('line', {
        x1: foot.x,
        y1: foot.y,
        x2: tip.x,
        y2: tip.y,
        stroke: '#101929',
        'stroke-width': 5,
      }),
      svg('line', {
        x1: foot.x,
        y1: foot.y,
        x2: top.x,
        y2: top.y,
        stroke: gold,
        'stroke-width': 3,
      }),
      svg('circle', { cx: tip.x, cy: tip.y, r: 2.5, fill: blue }),
    );
  }
  return (
    'Shadow length · left ' +
    left.length.toFixed(2) +
    ' m, right ' +
    right.length.toFixed(2) +
    ' m. ' +
    (Math.abs(offset) === 1
      ? 'One tip lines up with its rod.'
      : 'Tips point ' + (offset > 1 ? 'left' : offset < -1 ? 'right' : 'inward') + '.')
  );
}

function pole(view: SVGSVGElement, seconds: number, impulse: number) {
  const angle = twist(seconds, impulse);
  // Top view beside a trace of angular displacement. The pole is the pivot.
  view.append(
    label(9, 15, 'From above'),
    svg('path', { d: 'M12 49H96 M120 43H289', stroke: '#566982' }),
    svg('line', {
      x1: 12,
      y1: 49,
      x2: 12 + 82 * Math.cos(angle),
      y2: 49 - 82 * Math.sin(angle),
      stroke: gold,
      'stroke-width': 4,
    }),
    svg('circle', { cx: 12, cy: 49, r: 5, fill: blue }),
    svg('polyline', {
      points: Array.from({ length: 201 }, (_, i) =>
        [120 + 0.84 * i, 43 - 85 * twist(i / 50, impulse)].join(','),
      ).join(' '),
      fill: 'none',
      stroke: blue,
      'stroke-width': 1.6,
    }),
    svg('circle', { cx: 120 + 42 * seconds, cy: 43 - 85 * angle, r: 4, fill: gold }),
    label(117, 78, '0 s'),
    label(269, 78, '4 s'),
  );
  return 'Crossbar turn ' + ((angle * 180) / Math.PI).toFixed(1) + '° after a single push.';
}

function jumps(view: SVGSVGElement, seconds: number, speed: number) {
  const lanes = [
    [1.62, 20, 'Moon', blue],
    [9.8, 172, 'Earth', gold],
  ] as const;
  for (const [g, x, name, colour] of lanes) {
    const at = flight(seconds, speed, g);
    const height = 72 - 17 * at.height;
    view.append(
      label(x, 16, name, colour),
      svg('line', { x1: x, y1: 72, x2: x + 110, y2: 72, stroke: '#63758e' }),
      svg('polyline', {
        points: Array.from({ length: 41 }, (_, i) => {
          const point = flight((at.duration * i) / 40, speed, g);
          return [x + 14 + 17 * point.range, 72 - 17 * point.height].join(',');
        }).join(' '),
        fill: 'none',
        stroke: colour,
        'stroke-dasharray': '2 2',
      }),
      svg('rect', { x: x - 4, y: height - 4, width: 8, height: 8, fill: colour }),
      svg('circle', { cx: x + 14 + 17 * at.range, cy: height, r: 3.4, fill: colour }),
    );
  }
  return lanes
    .map(([g, , name]) => {
      const at = flight(seconds, speed, g);
      return name + ' ' + at.height.toFixed(2) + ' m, ' + at.duration.toFixed(2) + ' s flight';
    })
    .join(' · ');
}

function telescope(view: SVGSVGElement, aperture: number, distance: number) {
  const { minimum, angle, stage } = separation(aperture, distance * 1000);
  const scale = 133 / Math.max(minimum, 4.3);
  for (const [name, span, y, colour] of [
    ['Lander', 4.3, 27, gold],
    ['Limit', minimum, 60, blue],
  ] as const) {
    view.append(
      label(10, y + 4, name, colour),
      svg('rect', { x: 70, y: y - 6, width: span * scale, height: 12, fill: colour }),
      label(219, y + 4, span.toFixed(1) + ' m', colour),
    );
  }
  const mas = (180 / Math.PI) * 3600000;
  return (
    'Angular width ' +
    (stage * mas).toFixed(2) +
    ' mas · limit ' +
    (angle * mas).toFixed(2) +
    ' mas.'
  );
}

const experiments: readonly Experiment[] = [
  {
    question: 'Where are the stars?',
    controls: [['Exposure', 0, 12, 1, 0, ' stops']],
    draw: scene,
    basis:
      'Each stop doubles the light. Can you see the stars before the ground turns white? The [exposure trade-off](moonCameraStops) is real. This model uses example brightnesses and a 1% detection threshold. Compare [the sky above Aldrin](moonCrossbar).',
  },
  {
    question: 'Why do shadows diverge?',
    controls: [
      ['Right slope', -15, 15, 1, 0, '°'],
      ['Camera offset', -1.5, 1.5, 0.1, 0, ' m'],
    ],
    draw: shadows,
    basis:
      'Two vertical metre rods receive parallel light from one Sun, 25° above the horizon. Move the camera sideways to test [perspective](moonParallelShadows). Tilt the right patch of [ground](moonCrewTerrain) to change the shadow itself. Blue dots mark the tips.',
  },
  {
    question: 'Can a flag move in vacuum?',
    controls: [
      ['Elapsed', 0, 4, 0.1, 0, ' s'],
      ['Initial turn', 0, 2.2, 0.1, 1.5, ' rad/s'],
    ],
    draw: pole,
    basis:
      'A [crossbar held out the fabric](moonCrossbar). Try twisting the pole once. The graph traces a [damped swing](moonDampedPole) in vacuum. The support loses energy internally. A one-second cycle and 0.55 per second decay rate are illustrative. The model omits fabric motion.',
  },
  {
    question: 'How long is a lunar jump?',
    controls: [
      ['Elapsed', 0, 4, 0.1, 0.2, ' s'],
      ['Upward speed', 0.5, 3, 0.1, 2, ' m/s'],
    ],
    draw: jumps,
    basis:
      'Squares jump vertically. Dots trace a dust grain also moving sideways at 1.5 m/s. Compare the [same launch](moonBallisticFlight) under [lunar and Earth gravity](moonGravityValues). Both runs omit air drag to isolate gravity. Real air slows dust on Earth.',
  },
  {
    question: 'Can we resolve the lander?',
    controls: [
      ['Aperture', 2, 100, 2, 10, ' m'],
      ['Distance', 350, 410, 1, 384, ' 000 km'],
    ],
    draw: telescope,
    basis:
      'Compare the [4.3 m descent stage](apolloStageWidth) with the [Rayleigh limit](moonOpticalLimit) for two points, in milliarcseconds (mas). That limit is 1.22 times wavelength divided by aperture, in radians. Assume a circular mirror, 550 nm light and no atmosphere. Recognising detail requires finer resolution.',
  },
];

function dial([name, min, max, step, initial, unit]: Dial) {
  const input = element('input', {
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(initial),
    'aria-label': name,
  });
  const reading = element('span', { 'aria-hidden': 'true' });
  return {
    input,
    row: element('label', {}, name, input, reading),
    read() {
      const value = Number(input.value);
      reading.textContent = value.toFixed(step < 1 ? 1 : 0) + unit;
      input.setAttribute('aria-valuetext', reading.textContent);
      return value;
    },
  };
}

/** Every change comes from the reader. The diagram also has a numerical equivalent. */
export function moonPhysics(first: 'exposure' | 'telescope' = 'exposure'): HTMLElement {
  const select = element(
    'select',
    { 'aria-label': 'Moon experiment' },
    ...experiments.map(({ question }) => element('option', {}, question)),
  );
  if (first === 'telescope')
    select.selectedIndex = experiments.findIndex((item) => item.draw === telescope);
  const reset = element('button', { type: 'button' }, 'Reset');
  const lab = element('div', { class: 'moon-physics' });
  const top = element('div', {}, select, reset);
  const view = svg('svg', { viewBox: '0 0 300 84', 'aria-hidden': 'true' });
  const outcome = element('output', { 'aria-live': 'polite' });
  const details = element('details', { class: 'told-more' });
  const controls = element('div', { class: 'moon-controls' });
  lab.append(top, view, outcome, controls, details);
  function choose() {
    const experiment = experiments[select.selectedIndex];
    if (!experiment) return;
    const [first, second] = experiment.controls;
    const main = dial(first);
    const extra = second && dial(second);
    const update = () => {
      view.replaceChildren();
      outcome.textContent = experiment.draw(view, main.read(), extra?.read() ?? 0);
      step.disabled = Number(main.input.value) >= Number(main.input.max);
    };
    const step = element(
      'button',
      { type: 'button', 'aria-label': 'Step ' + first[0].toLowerCase() + ' forward' },
      'Step',
    );
    step.addEventListener('click', () => {
      main.input.value = (Number(main.input.value) + Number(main.input.step)).toFixed(1);
      update();
    });
    controls.replaceChildren(main.row, ...(extra ? [extra.row] : []), step);
    main.input.addEventListener('input', update);
    extra?.input.addEventListener('input', update);
    details.replaceChildren(
      element('summary', {}, 'Model and sources'),
      citedParagraph(experiment.basis),
    );
    update();
  }
  select.addEventListener('change', choose);
  reset.addEventListener('click', choose);
  choose();
  return lab;
}
