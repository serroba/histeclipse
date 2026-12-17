/**
 * Life through time (#358): a fossil group's genera as a radial tree of time, after the
 * fan-shaped trees of life (Hug et al. 2016). Time runs from the centre to the rim. The
 * ring marks the same moment as the map beside it. Picking a genus or a group lights
 * its line back to the centre.
 * Drawn on 2D canvases. DOM glue, covered by the Playwright suite; the layout and the placing in
 * time and space are in `data/lineages.ts`.
 */

import { aliveAt, type LineageGroup, type Lineages } from '../../data/lineages';
import { describeLineage, showLegend, type OpenGlobe } from './lineagesFocus';
import { roundMa, type LineagesView } from '../../state/viewState';
import { elementAt } from '../../util/arrays';
import { errorMessage } from '../../util/errors';
import { element } from '../../ui/dom';
import { createTransport } from '../../ui/transport';
import { drawFan, genusAtFan, litPath } from './lineagesFan';
import { treeControls } from './lineagesControls';
import { gestures } from './lineagesInput';
import type { DepthView } from './depthView';
import { createMomentMap } from './lineagesMap';
import { arrange, type Loaded, type Moment } from './lineagesTree';
import {
  capital,
  span,
  momentWords,
  playStep,
  tipKind,
  zoomAbout as zoomedAbout,
} from './lineagesWords';
import '../../ui/stageSheet.css';

type View = LineagesView & { readonly resume?: boolean };

export interface LineagesSheet {
  readonly dialog: HTMLDialogElement;
  /** Open at a group, perhaps one of its names picked out, or close (null). */
  show(view: View | null): void;
}

/** Where the pointer is over a canvas, and the genus under it, for the tooltip. */
interface Hover {
  readonly x: number;
  readonly y: number;
  readonly index: number;
}

export function createLineagesSheet(
  /** Asked to open at a group, perhaps a name picked out, or to close: the view decides. */
  request: (view: LineagesView | null) => void,
  /** A group's lines, loaded the first time it is shown. */
  load: (group: LineageGroup) => Promise<Lineages>,
  /** The elevation map's url for a moment (Ma, a multiple of 5 up to 540). */
  floorUrl: (ma: number) => string,
  /** Go to deep time at a moment, facing a place, with the fossils showing and its finds ringed. */
  onGlobe: OpenGlobe,
  /** The book that says where the lines come from. */
  why: HTMLElement,
): LineagesSheet {
  let depth: DepthView | undefined;
  function onRequest(view: LineagesView | null): void {
    request(view && wanted?.depth ? { ...view, depth: true } : view);
  }
  const { toggle, close, groupButtons, bar } = treeControls(
    (group) => {
      onRequest({ group, pick: null, at: roundMa(at) });
    },
    () => {
      if (!wanted || !current) return;
      playing = false;
      const next = { ...wanted, at: roundMa(at) };
      delete next.resume;
      if (next.depth) delete next.depth;
      else next.depth = true;
      request(next);
    },
  );
  const transport = createTransport(
    {
      play: {
        className: 'lineages-play',
        attributes: { 'data-testid': 'lineages-play' },
      },
      slider: {
        class: 'lineages-slider',
        'aria-label': 'Million years ago',
        'data-testid': 'lineages-slider',
        step: '0.5',
      },
      over: true,
    },
    {
      onPlay(play) {
        if (current === null) return;
        if (play && at <= -Number(slider.max) + 0.01) at = -Number(slider.min);
        playing = play;
        setMoment(at);
        if (!play) remember();
      },
      onSlide(value) {
        playing = false;
        setMoment(-value);
        remember();
      },
    },
  );
  const moment = element('span', { class: 'lineages-moment', 'aria-live': 'off' });
  const { play, slider } = transport;
  const clock = element('div', { class: 'lineages-clock' }, play, slider, moment);
  const status = element('p', { class: 'stage-status', role: 'status' }, 'Loading the tree…');
  const legend = element('div', { class: 'stage-legend stage-key' });
  const canvas = element('canvas', {
    class: 'lineages-fan',
    'data-testid': 'lineages-canvas',
    'aria-label':
      'The tree through time: the group starts at the centre and time runs outward, the ring is the slider’s moment. Drag to move, scroll or pinch to zoom, double-click to fit',
  });
  const mapCanvas = element('canvas', {
    class: 'lineages-map',
    'data-testid': 'lineages-map',
    'aria-label':
      'The world at the slider’s moment, with the genera then living where their finds lay',
  });
  const mapCaption = element('p', { class: 'lineages-map-caption' });
  const tip = element('div', { class: 'lineages-tip', role: 'tooltip', hidden: '' });
  const fanFrame = element('div', { class: 'lineages-fan-frame' }, canvas);
  const side = element(
    'div',
    { class: 'lineages-side' },
    element('div', { class: 'lineages-map-frame' }, mapCanvas),
    mapCaption,
    legend,
  );
  const stage = element('div', { class: 'lineages-stage' }, fanFrame, side, tip);
  const focus = element('div', { class: 'stage-focus', 'data-testid': 'lineages-focus' });
  const whole = element('button', { type: 'button', class: 'why-all' }, 'The whole group');
  const dialog = element(
    'dialog',
    { class: 'famous-dialog stage-sheet lineages-sheet', 'aria-labelledby': 'lineages-title' },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'lineages-title' }, 'Life through time ', why),
      toggle,
      close,
    ),
    element(
      'div',
      { class: 'stage-body' },
      bar,
      stage,
      clock,
      element(
        'p',
        { class: 'depth-note' },
        'Beads mark recorded finds. Rings show where a genus’s fossil span crosses the plane, including gaps. Branches show classification. First and last finds alone cannot date a split or extinction.',
      ),
      status,
      focus,
      element(
        'p',
        { class: 'stage-note' },
        'From the Paleobiology Database’s classification and finds. A family or order branches when its oldest member first appears: an estimate from the fossils found, not a moment anyone saw. On the map a genus stands where it was found in each 5 million years, at each place apart (finds within 500 km are one), and nothing is drawn between: a genus found in Asia then in North America was found in both, not seen crossing. Footprints and eggs are left out.',
      ),
      element('div', { class: 'why-actions' }, whole),
    ),
  );
  transport.join(dialog);
  close.addEventListener('click', () => {
    onRequest(null);
  });
  whole.addEventListener('click', () => {
    if (wanted !== null) onRequest({ group: wanted.group, pick: null, at: roundMa(at) });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dialog.open) onRequest(null);
  });

  const groups = new Map<LineageGroup, Promise<Loaded>>();
  let wanted: View | null = null;
  let shown = '';
  let current: Loaded | null = null;
  /** The picked node, -1 for none; and its lines, lit. */
  let picked = -1;
  let updateEvidence: ((ma: number) => void) | undefined;
  let pickedPath: Path2D | null = null;
  /** The playhead (Ma), and whether it is moving towards the present. */
  let at = 0;
  let playing = false;
  let lastFrame = 0;
  let frameRequest = 0;
  /** The name picked when last drawn, to move the playhead only when the pick changes. */
  let lastPick: number | undefined;
  /** The view of the fan: zoom about the centre, and how far it is moved (CSS pixels). */
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let hover: Hover | null = null;
  let mapHover: Hover | null = null;
  let living: number[] = [];
  const map = createMomentMap(mapCanvas, floorUrl, () => {
    const now = momentNow();
    if (now !== null) map.draw(now);
  });

  // Update the share link without treating our own clock as an incoming navigation.
  let lastSaved = 0;
  function remember(): void {
    if (!wanted || current?.lineages.id !== wanted.group) return;
    const { group, pick, site } = wanted;
    const view: LineagesView = {
      ...(wanted.depth ? { depth: true } : {}),
      group,
      pick,
      at: roundMa(at),
      ...(site === undefined ? {} : { site }),
    };
    if (wanted.at === view.at) return;
    wanted = view;
    shown = keyOf(view);
    onRequest(view);
  }

  function tick(time: number): void {
    frameRequest = 0;
    if (!playing || current === null || !dialog.open) {
      lastFrame = 0;
      return;
    }
    const seconds = lastFrame === 0 ? 0 : Math.min(0.1, (time - lastFrame) / 1000);
    lastFrame = time;
    const step = playStep(at, -Number(slider.min), -Number(slider.max), seconds);
    playing = step.playing;
    setMoment(step.at);
    if (!playing || time - lastSaved >= 500) {
      lastSaved = time;
      remember();
    }
  }

  function setMoment(ma: number): void {
    if (current === null) return;
    at = Math.min(-Number(slider.min), Math.max(-Number(slider.max), ma));
    transport.render(playing, -at);
    const data = current;
    living = data.genera.filter((index) => aliveAt(elementAt(data.lineages.nodes, index), at));
    const words = momentWords(at, living.length);
    moment.textContent = wanted?.depth
      ? words.line.replace(' living', ' across the full group')
      : words.line;
    canvas.dataset['ma'] = at.toFixed(1);
    mapCaption.textContent =
      at > data.oldest || at < data.youngest
        ? 'This moment is outside the group’s fossil record. Return to the globe or move the slider into its range.'
        : words.caption;
    updateEvidence?.(at);
    map.load(at);
    draw();
    if (playing && frameRequest === 0) frameRequest = requestAnimationFrame(tick);
    if (!playing) lastFrame = 0;
  }

  function prepare(group: LineageGroup): Promise<Loaded> {
    let loading = groups.get(group);
    if (loading === undefined) {
      loading = load(group).then(arrange);
      loading.catch(() => groups.delete(group));
      groups.set(group, loading);
    }
    return loading;
  }

  /** The tree at the playhead, once a group has loaded. */
  function momentNow(): Moment | null {
    return current === null
      ? null
      : { data: current, at, picked, pickedPath, living, site: wanted?.site };
  }

  function draw(): void {
    const now = momentNow();
    if (now !== null) {
      if (wanted?.depth && depth) {
        try {
          depth.draw(now);
        } catch {
          fallback(wanted);
        }
      } else drawFan(canvas, now, { zoom, panX, panY });
      map.draw(now);
    }
    placeTip();
  }

  /** The node at a point on the fan, if near enough. */
  function fanAt(x: number, y: number): number | undefined {
    const now = momentNow();
    return now === null ? undefined : genusAtFan(canvas, now, { zoom, panX, panY }, x, y);
  }

  /** The living genus at a point on the map, if near enough. */
  function mapAt(x: number, y: number) {
    const now = momentNow();
    return now === null ? undefined : map.genusAt(now, x, y);
  }

  // ---- Pointing, moving and zooming ----

  function placeTip(): void {
    const data = current;
    const over = hover ?? mapHover;
    if (data === null || over === null) {
      tip.hidden = true;
      return;
    }
    const node = elementAt(data.lineages.nodes, over.index);
    tip.replaceChildren(
      element('strong', {}, node.name),
      element('span', {}, capital(span(node.first, node.last))),
      element('span', {}, tipKind(data.lineages, data.genera, node)),
    );
    const box = stage.getBoundingClientRect();
    const source = (hover === null ? mapCanvas : canvas).getBoundingClientRect();
    const left = Math.min(box.width - 190, over.x + source.left - box.left + 12);
    tip.style.left = `${String(Math.max(0, left))}px`;
    tip.style.top = `${String(over.y + source.top - box.top + 12)}px`;
    tip.hidden = false;
  }

  function pickAt(index: number | undefined, site?: number): void {
    if (index !== undefined && current !== null) {
      onRequest({
        group: current.lineages.id,
        pick: elementAt(current.lineages.nodes, index).pbdb,
        ...(site === undefined ? {} : { site }),
        at: roundMa(at),
      });
    }
  }

  gestures(canvas, {
    hover(point) {
      const index = point ? fanAt(point.x, point.y) : undefined;
      hover = point && index !== undefined ? { ...point, index } : null;
      canvas.style.cursor = index === undefined ? (zoom > 1 ? 'grab' : 'default') : 'pointer';
      placeTip();
    },
    drag(dx, dy) {
      if (zoom > 1) {
        panX += dx;
        panY += dy;
        hover = null;
        draw();
      }
    },
    zoom({ x, y }, factor) {
      const middle = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 };
      ({ zoom, panX, panY } = zoomedAbout({ zoom, panX, panY }, x, y, factor, middle));
      draw();
    },
    tap({ x, y }) {
      pickAt(fanAt(x, y));
    },
    reset() {
      zoom = 1;
      panX = 0;
      panY = 0;
      draw();
    },
  });
  mapCanvas.addEventListener('pointermove', (event) => {
    const point = local(event, mapCanvas);
    const index = mapAt(point.x, point.y)?.index;
    mapHover = index === undefined ? null : { ...point, index };
    mapCanvas.style.cursor = index === undefined ? 'default' : 'pointer';
    placeTip();
  });
  mapCanvas.addEventListener('pointerleave', () => {
    mapHover = null;
    placeTip();
  });
  mapCanvas.addEventListener('click', (event) => {
    const point = local(event, mapCanvas);
    const hit = mapAt(point.x, point.y);
    if (hit && current) {
      playing = false;
      setMoment(at);
      pickAt(hit.index, hit.site);
    }
  });
  new ResizeObserver(() => {
    if (dialog.open) draw();
  }).observe(stage);

  function positionClock(data: Loaded, view: View, index: number | undefined): void {
    slider.min = String(-Math.max(data.oldest, view.at ?? data.oldest));
    slider.max = String(-Math.min(data.youngest, view.at ?? data.youngest));
    if (view.at !== undefined) {
      at = view.at;
      playing =
        Boolean(view.resume) &&
        at <= data.oldest &&
        at > data.youngest &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } else if (index !== undefined && index !== lastPick) {
      // A newly picked name's line shows whole: the playhead at its last appearance.
      playing = false;
      at = elementAt(data.lineages.nodes, index).last;
    }
  }

  function projection(view: View): void {
    const active = view.depth === true && depth !== undefined;
    dialog.classList.toggle('is-depth', active);
    toggle.textContent = active ? '2D fan' : '3D tree';
    toggle.setAttribute('aria-pressed', String(active));
    canvas.hidden = active;
    hover = null;
    if (depth) depth.root.hidden = !active;
    const now = momentNow();
    if (active && depth && now) {
      const crown = depth.prepare(now);
      slider.min = String(-Math.max(crown.oldest, at));
      slider.max = String(-Math.min(crown.youngest, at));
    }
  }

  function fallback(view: View): void {
    const fan = { ...view };
    delete fan.depth;
    request(fan);
  }
  function render(): void {
    if (wanted === null) return;
    const view = wanted;
    if (view.depth && !depth) {
      void import('./depthView')
        .then(({ createDepthView }) => {
          if (wanted !== view) return;
          depth = createDepthView((index, ma) => {
            if (current)
              onRequest({
                group: current.lineages.id,
                pick: elementAt(current.lineages.nodes, index).pbdb,
                at: ma ?? roundMa(at),
              });
          });
          fanFrame.append(depth.root);
          render();
        })
        .catch(() => {
          if (wanted === view) fallback(view);
        });
      return;
    }
    void prepare(view.group).then(
      (data) => {
        if (wanted !== view) return;
        status.hidden = true;
        if (current !== data) {
          current = data;
          zoom = 1;
          panX = 0;
          panY = 0;
          map.reset();
          canvas.dataset['genera'] = String(data.genera.length);
          canvas.dataset['group'] = data.lineages.id;
          lastPick = undefined;
          showLegend(legend, data);
          // A new group grows from its start, unless motion is unwelcome or a name is picked
          // (then its whole line shows, below).
          const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          playing = !still && view.pick === null;
          at = playing ? data.oldest : data.youngest;
        }
        const index = view.pick === null ? undefined : data.byPbdb.get(view.pick);
        picked = index ?? -1;
        pickedPath = index === undefined ? null : litPath(data, index);
        positionClock(data, view, index);
        lastPick = index;
        projection(view);
        updateEvidence = describeLineage(
          focus,
          data,
          index,
          onRequest,
          () => {
            remember();
            return { at: roundMa(at), site: wanted?.site, playing };
          },
          onGlobe,
        );
        setMoment(at);
      },
      (error: unknown) => {
        if (wanted !== view) return;
        shown = '';
        status.hidden = false;
        status.textContent = `Could not draw the tree: ${errorMessage(error)}`;
      },
    );
  }

  function show(view: View | null): void {
    const key = keyOf(view);
    if (key === shown) return;
    shown = key;
    if (view === null) {
      wanted = null;
      playing = false;
      if (dialog.open) dialog.close();
      return;
    }
    if (current?.lineages.id !== view.group) {
      playing = false;
      current = null;
      hover = mapHover = null;
      tip.hidden = true;
      updateEvidence = undefined;
      focus.replaceChildren();
      status.textContent = 'Loading the tree…';
    }
    wanted = view;
    for (const [group, button] of groupButtons) {
      button.setAttribute('aria-pressed', String(group === view.group));
    }
    if (!dialog.open) dialog.show();
    if (current?.lineages.id !== view.group) status.hidden = false;
    render();
  }

  return { dialog, show };
}

function local(event: MouseEvent, target: HTMLElement): { x: number; y: number } {
  const box = target.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

function keyOf(view: View | null): string {
  return view === null ? '' : [view.group, view.pick, view.at, view.site, view.depth].join(':');
}
