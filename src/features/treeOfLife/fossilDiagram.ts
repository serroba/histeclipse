import type { Lineage, Lineages } from '../../data/lineages';
import { svg } from '../../ui/storyTreeDrawing';
import { elementAt } from '../../util/arrays';
import { commonBranch } from './fossilBranches';

interface Point {
  x: number;
  y: number;
}
export interface Frame {
  depth: number;
  width: number;
  height: number;
  site: Point | null;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fade = (value: number) => String(Math.min(1, Math.max(0, value)));
const pos = (p: Point) => String(p.x) + ' ' + String(p.y);

// The three mapped relatives settle along the horizon as the time tree rises.
export function throughTime(depth: number): number {
  const t = Math.min(1, Math.max(0, (depth - 0.64) / 0.36));
  return t * t * (3 - 2 * t);
}

function join(parent: Point, tip: Point, lit: boolean) {
  const mid = (parent.y + tip.y) / 2;
  return svg('path', {
    class: lit ? 'lit' : '',
    d:
      'M' +
      pos(parent) +
      ' C' +
      pos({ x: parent.x, y: mid }) +
      ' ' +
      pos({ x: tip.x, y: mid }) +
      ' ' +
      pos(tip),
  });
}
function name(branch: Lineage, point: Point, left: boolean, depth: number) {
  return svg(
    'g',
    { transform: 'translate(' + pos(point) + ')' },
    svg('circle', { r: '4' }),
    svg(
      'text',
      {
        x: left ? '-11' : '11',
        y: '4',
        'text-anchor': left ? 'end' : 'start',
        opacity: fade((depth - 0.76) * 5),
      },
      branch.name,
    ),
  );
}

// The dotted link is to a site, never an edge implying ancestry or a migration.
function tether(plane: SVGSVGElement) {
  const path = svg('path');
  const ring = svg('ellipse', { rx: '16', ry: '6' });
  const dot = svg('circle', { r: '4' });
  const group = svg('g', { class: 'fossil-thread' }, path, ring, dot);
  return (at: Point, site: Point | null, depth: number) => {
    if (!site) {
      group.remove();
      return;
    }
    const handle = { x: at.x + (at.x - site.x) * 0.19, y: mix(at.y, site.y, 0.74) };
    path.setAttribute('d', 'M' + pos(at) + ' Q' + pos(handle) + ' ' + pos(site));
    for (const marker of [ring, dot]) {
      marker.setAttribute('cx', String(site.x));
      marker.setAttribute('cy', String(site.y));
    }
    if (!group.parentNode) {
      group.setAttribute('opacity', fade(depth * 3));
      plane.append(group);
    }
  };
}

function rest(
  plane: SVGSVGElement,
  site: Point | null,
  focus: number,
  buttons: HTMLButtonElement[],
) {
  if (plane.firstChild) plane.replaceChildren();
  buttons.forEach((button, i) => {
    button.hidden = i !== focus || !site;
    if (i === focus && site) {
      button.style.left = String(site.x) + 'px';
      button.style.top = String(site.y) + 'px';
      button.style.opacity = '1';
      button.disabled = false;
    }
  });
}

function departure(start: Point | null, site: Point | null, cx: number, h: number, t: number) {
  // The new site can be far from the original one. As the camera settles,
  // meet its actual projection, including any HUD inset or viewport change.
  const source = start ? { ...start } : { x: cx, y: 0.56 * h };
  if (t < 0.25 && site) {
    const blend = 1 - t / 0.25;
    // Remove the lens's linear displacement of the site before interpolating
    // the bead, so that its motion is independent of the frame rate.
    source.x = mix(source.x, (site.x - cx * t) / (1 - t), blend);
    source.y = mix(source.y, (site.y - 0.82 * h * t) / (1 - t), blend);
  }
  return source;
}

export function diagram(
  lines: Lineages,
  nodes: readonly Lineage[],
): { plane: SVGSVGElement; draw(frame: Frame, focus: number, buttons: HTMLButtonElement[]): void } {
  const root = nodes.length === 1 ? elementAt(lines.nodes, 0) : commonBranch(lines, nodes);
  const pair = commonBranch(lines, nodes.slice(1));
  const fork = nodes.length === 3 && root !== pair;
  const plane = svg('svg', { class: 'fossil-diagram', 'aria-hidden': 'true' });
  const link = tether(plane);
  let start: Point | null = null;
  let raised:
    | { w: number; h: number; focus: number; origin: Point; buttons: HTMLButtonElement[] }
    | undefined;
  function draw(
    { depth: t, width: w, height: h, site }: Frame,
    focus: number,
    buttons: HTMLButtonElement[],
  ) {
    // At full height only the projected site moves during an orbit or map pan.
    if (
      t === 1 &&
      raised?.w === w &&
      raised.h === h &&
      raised.focus === focus &&
      raised.buttons === buttons
    ) {
      link(raised.origin, site, t);
      return;
    }
    raised = undefined;
    // Don't construct hidden paths on every frame of an ordinary orbit.
    if (!t) {
      start = site;
      rest(plane, site, focus, buttons);
      return;
    }
    const spread = Math.min(w * 0.32, h * 0.44),
      cx = w / 2;
    const source = departure(start, site, cx, h, t);
    const width = 1 - (1 - t) ** 3;
    const fan = (mixX: number, mixY: number): Point => ({
      x: mix(source.x, cx + spread * mixX, width),
      y: mix(source.y, h * mixY, t),
    });
    const base = fan(fork ? -0.34 : 0, 0.615);
    const stem = fan(0.39, 0.5);
    const sky = throughTime(t);
    const tips = nodes.map((_, i) => {
      const tip = fan(i - (nodes.length - 1) / 2, i === 1 && nodes.length === 3 ? 0.3 : 0.373);
      return { x: tip.x, y: mix(tip.y, h * 0.749, sky) };
    });
    const origin = elementAt(tips, focus);
    const ring = fan(0, 0.373);
    const tree = svg(
      'g',
      { opacity: fade(Math.min((t - 0.12) * 1.95, 1 - sky)) },
      svg('ellipse', {
        class: 'fossil-plane',
        cx: String(ring.x),
        cy: String(ring.y),
        rx: String(spread * 1.32 * width),
        ry: String(h * 0.073 * t),
      }),
    );
    if (fork) tree.append(join(base, stem, focus !== 0));
    tips.forEach((point, i) => {
      tree.append(join(fork && i !== 0 ? stem : base, point, i === focus));
      const button = elementAt(buttons, i);
      button.style.left = String(point.x) + 'px';
      button.style.top = String(point.y) + 'px';
      button.style.opacity = i === focus ? '1' : fade((t - 0.35) * 5);
      button.hidden = i !== focus && t <= 0.35;
      button.disabled = i !== focus && t < 0.5;
    });
    tree.append(name(root, base, true, t));
    if (fork) tree.append(name(pair, stem, false, t));
    plane.replaceChildren(tree);
    link(origin, site, t);
    if (t === 1) raised = { w, h, focus, origin, buttons };
  }
  return { plane, draw };
}
