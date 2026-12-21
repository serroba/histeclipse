import { element } from '../../ui/dom';
import type { Lineages } from '../../data/lineages';
import type { Moment } from './lineagesTree';
import { gestures } from '../../ui/orbitGestures';
import { drawDepth, nearestHit, type Hit } from './depthDraw';
import { crownOf, pathTo, type Camera, type Crown } from './depthLayout';
import { portrait } from './depthPortrait';
import { nodePanel, type EvidenceSources } from './nodePanel';
export type { EvidenceSources };
import './depthView.css';

type Select = (index: number, ma?: number) => void;
interface DepthMoment {
  readonly lineages: Lineages;
  readonly picked: number;
  readonly site?: number | undefined;
  readonly at: number;
  readonly whole?: boolean;
}

// The live globe already has the lineages, so it can skip laying out the radial fan.
function moment(input: Moment | DepthMoment): DepthMoment {
  if ('lineages' in input) return input;
  return { lineages: input.data.lineages, at: input.at, picked: input.picked, site: input.site };
}

export interface DepthView {
  root: HTMLElement;
  dismiss: () => boolean;
  prepare: (now: Moment | DepthMoment) => Crown;
  draw: (now: Moment | DepthMoment) => void;
}

function control(label: string, text: string, action: () => void) {
  const button = element('button', { type: 'button', 'aria-label': label, title: label }, text);
  button.addEventListener('click', () => {
    action();
  });
  return button;
}
function bindOrbit(
  canvas: HTMLCanvasElement,
  camera: Camera,
  redraw: (continuous?: boolean) => void,
  hover: (index: number, x?: number) => void,
  hit: (x: number, y: number) => Hit | undefined,
  select: Select,
  sky: boolean,
) {
  function rotate(dx: number, dy: number, continuous = false) {
    hover(-1);
    camera.yaw += dx;
    camera.tilt = Math.max(0.06, Math.min(0.95, camera.tilt + dy));
    redraw(continuous);
  }
  function zoom(factor: number, continuous = false) {
    camera.zoom = Math.min(3, Math.max(0.65, camera.zoom * factor));
    redraw(continuous);
  }
  function reset() {
    hover(-1);
    Object.assign(camera, initial());
    redraw();
  }
  const keys: Record<string, () => void> = {
    ArrowLeft: rotate.bind(null, -0.2, 0),
    ArrowRight: rotate.bind(null, 0.2, 0),
    ArrowUp: rotate.bind(null, 0, 0.08),
    ArrowDown: rotate.bind(null, 0, -0.08),
    '+': zoom.bind(null, 1.2),
    '=': zoom.bind(null, 1.2),
    '-': zoom.bind(null, 1 / 1.2),
    Home: reset,
  };
  canvas.addEventListener('keydown', (e) => {
    const action = keys[e.key];
    if (!action) return;
    e.preventDefault();
    e.stopPropagation();
    action();
  });
  // A tap is handled on pointerup. On touch screens a subsequent synthetic
  // click can otherwise activate a link in the panel that just appeared.
  canvas.addEventListener(
    'touchend',
    (event) => {
      event.preventDefault();
    },
    { passive: false },
  );
  gestures(canvas, {
    pageScroll: !sky,
    hover(p) {
      const h = p ? hit(p.x, p.y) : undefined;
      canvas.style.cursor = h ? 'pointer' : 'grab';
      hover(h?.index ?? -1, p?.x);
    },
    drag(dx, dy) {
      rotate(dx * 0.009, dy * 0.005, true);
    },
    zoom(_, factor) {
      zoom(factor, true);
    },
    tap(p) {
      const h = hit(p.x, p.y);
      if (h) select(h.index, h.ma);
    },
    reset,
  });
  return element(
    'div',
    { class: 'depth-orbit' },
    control('Rotate left', '↶', rotate.bind(null, -0.35, 0)),
    control('Rotate right', '↷', rotate.bind(null, 0.35, 0)),
    control('Zoom out', '−', zoom.bind(null, 1 / 1.2)),
    control('Zoom in', '+', zoom.bind(null, 1.2)),
    control('Reset 3D view', 'Reset', reset),
  );
}
function initial(): Camera {
  return { yaw: -0.7, tilt: 0.35, zoom: 1 };
}

function recordButtons(now: DepthMoment, select: Select) {
  const group = element('div', { class: 'depth-records' });
  const node = now.lineages.nodes[now.picked];
  if (!node || node.track.length === 0) return group;
  group.append(element('span', {}, 'Finds · 5 Myr bins'));
  for (const ma of new Set(node.track.map((p) => p.ma))) {
    const sites = node.track.filter((p) => p.ma === ma).length;
    const label = String(ma) + ' Ma';
    const button = control(`${node.name} · ${label} · ${String(sites)} sites`, label, () => {
      select(node.index, ma);
    });
    button.dataset['bin'] = String(ma);
    group.append(button);
  }
  return group;
}

function treeCaption(sky: boolean) {
  const title = element('strong');
  const count = element('span');
  const genus = element('em', { hidden: '' });
  const root = element('div', { class: 'depth-caption' }, title, genus, count);
  function show(crown: Crown, now: DepthMoment) {
    title.textContent = crown.root.name;
    const picked = now.lineages.nodes[now.picked];
    genus.hidden = !sky || !picked || picked.track.length === 0;
    genus.textContent = picked?.name ?? '';
    count.textContent =
      crown.total === crown.tips.length
        ? `${String(crown.total)} genera`
        : `Sample · ${String(crown.tips.length)} of ${String(crown.total)} genera`;
  }
  return { root, show };
}

function controls(select: Select, sky: boolean) {
  const canvas = element('canvas', {
    class: 'depth-canvas',
    tabindex: '0',
    'data-testid': sky ? 'sky-depth-canvas' : 'depth-canvas',
    'aria-label':
      '3D fossil tree. Time runs up. Rings mark geological boundaries and the ends of the view. Drag or use arrow keys to rotate and tilt. Plus and minus zoom. Home resets.',
  });
  const caption = treeCaption(sky);
  const readout = element('span', { class: 'depth-readout' });
  const picker = element('select', { 'aria-label': 'Select a genus or group in 3D' });
  picker.addEventListener('change', () => {
    if (picker.value) select(Number(picker.value));
  });
  const records = element('div');
  const preview = element('div', { class: 'depth-preview', hidden: '' });
  const selection = element('div', { class: 'depth-selection', hidden: '' });
  const scene = element('div', { class: 'depth-scene' }, canvas, readout, preview);
  const root = element(
    'div',
    { class: sky ? 'depth-root depth-sky' : 'depth-root', hidden: '' },
    caption.root,
    scene,
    element('div', { class: 'depth-foot' }, selection, picker, records),
  );
  return { root, scene, canvas, caption, readout, picker, records, preview, selection };
}
function showInterval(now: DepthMoment, crown: Crown, readout: HTMLElement, records: HTMLElement) {
  const step = now.lineages.stepMa;
  const bin = Math.round(now.at / step) * step;
  const n = crown.tips.filter((b) => b.bins.includes(bin)).length;
  const text =
    now.at > crown.oldest || now.at < crown.youngest
      ? 'Outside this group’s fossil range. Move the slider into range.'
      : `Finds in ${String(step)} Myr · ${String(n)} of ${String(crown.tips.length)} genera`;
  if (readout.textContent === text && readout.dataset['bin'] === String(bin)) return;
  readout.dataset['bin'] = String(bin);
  readout.textContent = text;
  for (const b of records.querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(Number(b.dataset['bin']) === bin));
}

function showPicker(picker: HTMLSelectElement, crown: Crown, now: DepthMoment) {
  const options = (label: string, branches: Crown['branches']) =>
    element(
      'optgroup',
      { label },
      ...[...branches]
        .sort((a, b) => a.node.name.localeCompare(b.node.name))
        .map((b) => element('option', { value: String(b.node.index) }, b.node.name)),
    );
  picker.replaceChildren(
    element('option', { value: '' }, 'Genus or group…'),
    options('Genera', crown.tips),
    options(
      'Groups',
      crown.branches.filter((b) => !b.node.track.length),
    ),
  );
  picker.value = now.picked >= 0 ? String(now.picked) : '';
}

// Accumulate every finger movement, but paint the latest camera only once
// per display frame. A clock, keyboard or selection update already paints it.
function schedulePaint(paint: () => void) {
  let pending = 0;
  function flush() {
    pending = 0;
    paint();
  }
  return (continuous = false) => {
    if (continuous) {
      if (!pending) pending = requestAnimationFrame(flush);
    } else {
      if (pending) cancelAnimationFrame(pending);
      flush();
    }
  };
}

export function createDepthView(
  select: Select,
  { sky = false, sources }: { sky?: boolean; sources?: EvidenceSources | undefined } = {},
): DepthView {
  const { root, scene, canvas, caption, readout, picker, records, preview, selection } = controls(
    select,
    sky,
  );
  let now: DepthMoment | null = null,
    crown: Crown | null = null,
    hover = -1,
    hits: Hit[] = [];
  let path = new Set<number>();
  const camera = initial();
  const panel = nodePanel(sources, () => now, select);
  const redraw = schedulePaint(() => {
    if (!now || !crown) return;
    hits = drawDepth(canvas, { crown, camera, at: now.at, path, picked: now.picked, hover, sky });
    canvas.dataset['yaw'] = camera.yaw.toFixed(3);
  });
  const orbit = bindOrbit(
    canvas,
    camera,
    redraw,
    (index, x) => {
      if (hover !== index) {
        preview.hidden = index < 0;
        if (now && index >= 0) {
          preview.classList.toggle('at-right', (x ?? 0) < canvas.clientWidth / 2);
          preview.replaceChildren(portrait(now.lineages, index));
        }
        hover = index;
        redraw(true);
      }
    },
    (x, y) => nearestHit(hits, x, y),
    panel.pick,
    sky,
  );
  scene.append(orbit, panel.open, panel.root);
  function prepare(input: Moment | DepthMoment): Crown {
    const next = moment(input);
    if (
      crown &&
      now?.lineages === next.lineages &&
      now.picked === next.picked &&
      now.whole === next.whole
    )
      return crown;
    now = next;
    hover = -1;
    preview.hidden = true;
    const tree = now.lineages;
    selection.hidden = now.picked < 0;
    if (now.picked >= 0) selection.replaceChildren(portrait(tree, now.picked));
    const previous = crown?.root;
    crown = crownOf(tree, now.picked, now.whole);
    if (previous !== crown.root) Object.assign(camera, initial());
    path = pathTo(tree, now.picked);
    caption.show(crown, now);
    showPicker(picker, crown, now);
    records.replaceChildren(recordButtons(now, select));
    readout.textContent = ''; // New date buttons need their pressed state even in the same bin.
    return crown;
  }
  return {
    root,
    dismiss: panel.dismiss,
    prepare,
    draw(next) {
      now = moment(next);
      panel.sync(now);
      if (crown) showInterval(now, crown, readout, records);
      canvas.dataset['ma'] = now.at.toFixed(1);
      redraw();
    },
  };
}
