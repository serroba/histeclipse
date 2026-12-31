import type { Projection } from '../../globe/galaxyProjection';
import type { Fetch } from '../../util/fetchJson';
import { element } from '../../ui/dom';
import type { figureBackdrop } from './figureBackdrop';
import type { FigureFrame } from './figureProjection';
import { UNIVERSE, HOME, figureStops, stopIndex } from './figureScale';
import { figureSurvey, universeView } from './figureSurvey';
import { locate, paint } from './neighbourSky';
import { NEIGHBOURS, neighbourColour } from './neighbours';
import { observable } from './observable';

const landmarks = NEIGHBOURS.map((item) => ({ ...locate(item), item }));
type Pen = CanvasRenderingContext2D;

function inside(x: number, y: number, w: number, h: number) {
  return x >= 0 && x <= w && y >= 0 && y <= h;
}
function neighbours(ctx: Pen, view: Projection, frame: FigureFrame) {
  const distance = view.eye.length();
  const { width, height } = view;
  const taken = [{ x: frame.core.x, y: frame.core.y - 12, w: 96, h: 60 }];
  const labels = [];
  ctx.font = '500 12px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c9e1ff';
  for (const { centre, tip, item } of landmarks) {
    const point = view.project(centre);
    if (!point || item.distanceMly > distance * 2) continue;
    const { x, y, scale } = point;
    const separation = Math.hypot(frame.core.x - x, frame.core.y - y);
    if (!inside(x, y, width, height) || separation < 9) continue;
    const axis = view.project(tip);
    const angle = axis ? Math.atan2(axis.y - y, axis.x - x) : 0;
    const r = Math.max(4, Math.min(42, (scale * item.diameterKly) / 2000));
    ctx.globalAlpha = Math.min(1, (separation - 9) / 12, (2 - item.distanceMly / distance) * 2);
    paint(ctx, point, r, item.axisRatio, angle, neighbourColour(item), false);
    taken.push({ x, y, w: 2 * r, h: 2 * r });
    labels.push({ x, y, r, alpha: ctx.globalAlpha, name: item.name.split(' (')[0] ?? item.name });
  }
  // Reserve the galaxies first so names don't cover their neighbours.
  for (const { x, y, r, alpha, name } of labels) {
    ctx.globalAlpha = alpha;
    const w = ctx.measureText(name).width;
    const left = Math.min(width - 4 - w / 2, Math.max(4 + w / 2, x));
    for (const side of [1, -1]) {
      const row = y + side * (r + 13);
      if (row < 16 || row > height - 16 || Math.abs(left - x) > 38) continue;
      if (
        taken.some(
          (b) => Math.abs(b.x - left) < (b.w + w) / 2 + 6 && Math.abs(b.y - row) < b.h / 2 + 10,
        )
      )
        continue;
      ctx.fillText(name, left, row + 4);
      taken.push({ x: left, y: row, w, h: 18 });
      break;
    }
  }
  ctx.globalAlpha = 1;
}

function overlay(canvas: HTMLCanvasElement, view: Projection, frame: FigureFrame) {
  const { width, height } = view;
  const ratio = Math.min(window.devicePixelRatio, 2);
  const w = Math.round(width * ratio),
    h = Math.round(height * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  if (view.eye.length() < 20000) neighbours(ctx, view, frame);
  observable(ctx, view, view.eye.length());
}

function journeyHeading(field: HTMLElement) {
  const heading = field.parentElement?.querySelector('h2');
  const title = heading?.querySelector('span');
  const sub = heading?.querySelector('small');
  const name = title?.textContent ?? '';
  const count = sub?.textContent ?? '';
  return (outside: boolean, value: number) => {
    if (!heading || !title || !sub) return;
    const stage = figureStops[stopIndex(value)]?.label;
    const label = stage === 'Universe' ? 'Observable universe' : stage;
    const current = outside ? label : name;
    if (current !== undefined && title.textContent !== current) {
      title.textContent = current;
      sub.textContent = outside ? 'From ' + name : count;
      heading.classList.toggle('wide-view', outside);
    }
  };
}

interface Outer {
  draw(frame: FigureFrame): void;
  dispose(): void;
}

export function figureUniverse(
  field: HTMLElement,
  footer: HTMLElement,
  backdrop: ReturnType<typeof figureBackdrop>,
  request: Fetch,
  redraw: () => void,
  home: () => void,
): Outer {
  const heading = journeyHeading(field);
  const canvas = element('canvas', { 'aria-hidden': 'true', class: 'figure-outer', hidden: '' });
  const note = element('span', { class: 'figure-source-status figure-coverage', hidden: '' });
  const retry = element('button', { type: 'button', hidden: '' }, 'Retry');
  const origin = element('button', { type: 'button' }, 'My stars');
  const actions = element(
    'div',
    { class: 'figure-sources figure-return', hidden: '' },
    retry,
    origin,
  );
  footer.append(note, actions);
  field.prepend(canvas);
  const survey = backdrop ? figureSurvey(request, backdrop.drawOver, redraw) : null;
  retry.onclick = () => {
    survey?.retry();
  };
  origin.onclick = home;
  function draw(frame: FigureFrame) {
    const outside = frame.step > HOME / 90;
    heading(outside, frame.step * 90);
    footer.classList.toggle('beyond', outside);
    note.hidden = actions.hidden = !outside;
    canvas.hidden = frame.step <= 2;
    if (canvas.hidden) return;
    const view = universeView(frame, field.clientWidth, field.clientHeight);
    overlay(canvas, view, frame);
    const status = survey?.paint(view) ?? 'Galaxy landmarks only';
    retry.hidden = survey?.failed !== true;
    if (note.textContent !== status) note.textContent = status;
  }
  return {
    draw,
    dispose() {
      survey?.dispose();
    },
  };
}

export function outerGuide(value: number): string {
  if (value === UNIVERSE) return 'The outer ring marks our observable horizon.';
  return 'Tap the Milky Way to return to our galaxy.';
}
