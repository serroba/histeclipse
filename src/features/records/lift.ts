import { loadSky } from '../../data/sky';
import type { Globe } from '../../globe/globe';
import type { Investigation } from '../../state/viewState';
import { element } from '../../ui/dom';
import { horizonMotion } from '../../ui/horizonMotion';
import { svg } from '../../ui/storyTreeDrawing';
import type { PartContext } from '../part';
import { liftProjection } from './liftProjection';
import { liftSkies } from './liftSkies';
import type { StudyFrame } from './studyCase';
import './lift.css';

type View = Investigation['view'] | null;

interface Options {
  root: HTMLElement;
  globe: Globe;
  context: PartContext;
  change: (view: 'observer' | 'compare' | 'earth', candidate?: number) => void;
}

export interface Lift {
  readonly content: HTMLElement;
  show(view: View, frames: readonly StudyFrame[], candidate: number): void;
  readonly recentre: () => void;
  dispose(): void;
}

function person() {
  const icon = svg(
    'svg',
    { width: '24', height: '24', viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    svg('circle', { cx: '12', cy: '4', r: '2.5', fill: 'currentColor' }),
    svg('path', {
      d: 'M12 8v6m-4 7 4-7 4 7M5 10l7-2 6-4',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2.4',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  );
  const city = element('strong');
  const hint = element('span');
  const pin = element(
    'button',
    { type: 'button', class: 'lift-pin', hidden: '' },
    city,
    icon,
    hint,
  );
  return {
    pin,
    render(cityName: string, raised: boolean) {
      const message = raised ? '↓ Back to the sky' : '↑ Pull up or tap';
      if (city.textContent === cityName && hint.textContent === message) return;
      city.textContent = cityName;
      hint.textContent = message;
      pin.setAttribute(
        'aria-label',
        raised ? 'Return to the observer in ' + cityName : 'Compare nights in ' + cityName,
      );
    },
  };
}

function layout({ root, globe }: Options, pair: ReturnType<typeof liftSkies>) {
  const actor = person();
  const planet = element('button', { type: 'button', class: 'lift-planet' }, '↙ Whole planet');
  const city = element('small');
  const question = element('h2');
  const tools = element('div', { class: 'lift-tools' }, city, pair.hint, planet);
  const comparison = element(
    'section',
    { class: 'lift-comparison', 'aria-label': 'Compare nights' },
    tools,
    question,
    pair.root,
  );
  const content = element('div', { class: 'lift-content' });
  const anchor = element('div', { class: 'lift-anchor' });
  const projection = liftProjection(globe, actor.pin, anchor, pair.root);
  const world = element(
    'div',
    { class: 'lift-world', hidden: '' },
    projection.lines,
    comparison,
    content,
    anchor,
    actor.pin,
  );
  root.append(world);
  function render(frame: StudyFrame | undefined, days: boolean, depth: number) {
    const raised = depth > 0;
    world.hidden = !frame;
    world.dataset['depth'] = depth.toFixed(3);
    root.classList.toggle('is-lifted', raised);
    world.style.setProperty('--lift-depth', String(depth));
    comparison.hidden = !raised || days;
    content.hidden = !raised || !days;
    pair.visible(!comparison.hidden);
    if (frame) {
      actor.render(frame.city, depth >= 0.5);
      city.textContent = frame.city;
      question.textContent = frame.question;
    }
    projection.update(frame?.place ?? null, depth);
  }
  return { planet, world, content, pin: actor.pin, render };
}

/** Keep the observer attached to Earth, including during a partial pull. The
 * two cameras run only while their comparison is actually in the sky. */
export async function createLift(options: Options): Promise<Lift> {
  const { context, globe, change } = options;
  const catalogue = await loadSky(context.base + 'data/sky.json', context.fetchJson);
  const pair = liftSkies(catalogue, context.base, change);
  const ui = layout(options, pair);
  let view: View = null;
  let frame: StudyFrame | undefined;
  let destination: 'earth' | 'observer' | null = null;
  function centre() {
    if (frame)
      globe.setCamera(
        { target: frame.place, distance: 3.35 },
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'glide',
      );
  }
  const motion = horizonMotion(
    (depth) => {
      if (!frame) return;
      ui.render(frame, view === 'days', depth);
      if (depth === 1 && view === 'earth') change('compare');
      if (!depth && destination) {
        const next = destination;
        destination = null;
        change(next);
      }
    },
    centre,
    () => {
      destination = 'observer';
      centre();
    },
  );
  motion.bind(
    ui.pin,
    () => true,
    () => undefined,
  );
  ui.planet.addEventListener('click', () => {
    destination = 'earth';
    motion.travel(0, false);
  });
  function clear(next: View = null) {
    frame = undefined;
    destination = null;
    view = next;
    motion.clear();
    ui.render(undefined, false, 0);
    // Keep the paired pan and zoom while the reader checks the evidence.
    if (next !== 'evidence' && next !== 'guide') pair.render([], 0);
  }
  function show(next: View, frames: readonly StudyFrame[], candidate: number) {
    const selected = frames.find((f) => f.year === candidate) ?? frames[0];
    if (!selected || (next !== 'earth' && next !== 'compare' && next !== 'days')) {
      if (next !== view || frame) clear(next);
      return;
    }
    const entering = next !== view || frame?.city !== selected.city;
    frame = selected;
    view = next;
    pair.render(frames, candidate);
    if (entering) {
      destination = null;
      if (next === 'earth') motion.clear();
      else motion.travel(1);
    }
    if (entering || motion.depth() > 0) ui.render(frame, next === 'days', motion.depth());
  }
  return {
    content: ui.content,
    recentre: pair.reset,
    show,
    dispose() {
      clear();
      ui.world.remove();
    },
  };
}
