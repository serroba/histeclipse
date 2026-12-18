import { wrap } from '../../atlas/world';
import { element } from '../../ui/dom';
import { gestures } from '../../ui/orbitGestures';
import type { Camera } from './lineageWorld';
import type { Place } from '../../data/lineages';

export function globeNavigation(
  canvas: HTMLCanvasElement,
  camera: Camera,
  ready: () => boolean,
  redraw: () => void,
  focus: () => Place | undefined,
): HTMLElement {
  const turn = element('div', { class: 'world-turn', hidden: '' });
  let frame = 0,
    timer = 0;
  function render() {
    frame = 0;
    redraw();
  }
  function move(dx: number, dy: number, factor = 1, continuous = false) {
    if (!ready()) return;
    camera.longitude = wrap(camera.longitude + dx);
    camera.latitude = Math.min(90, Math.max(-90, (camera.latitude ?? 0) + dy));
    camera.zoom = Math.min(6, Math.max(1, (camera.zoom ?? 1) * factor));
    clearTimeout(timer);
    camera.orbited = true;
    camera.moving = continuous;
    if (!continuous) {
      redraw();
      return;
    }
    if (!frame) frame = requestAnimationFrame(render);
    timer = window.setTimeout(() => {
      camera.moving = false;
      redraw();
    }, 120);
  }
  function home() {
    const point = focus();
    if (!ready()) return;
    camera.latitude = point?.latitude ?? 0;
    camera.longitude = point?.longitude ?? 0;
    camera.zoom = 1;
    move(0, 0);
  }
  const actions: Record<string, () => void> = {
    ArrowLeft: () => {
      move(-15, 0);
    },
    ArrowRight: () => {
      move(15, 0);
    },
    ArrowUp: () => {
      move(0, 15);
    },
    ArrowDown: () => {
      move(0, -15);
    },
    '+': () => {
      move(0, 0, 1.4);
    },
    '-': () => {
      move(0, 0, 1 / 1.4);
    },
    Home: home,
  };
  bindButtons(turn, canvas, actions);
  bindOrbit(canvas, camera, move, home);
  return turn;
}

function bindOrbit(
  canvas: HTMLCanvasElement,
  camera: Camera,
  move: (x: number, y: number, factor: number, continuous: boolean) => void,
  home: () => void,
) {
  const active = () => canvas.classList.contains('is-globe');
  let travel = 0;
  canvas.addEventListener('pointerdown', () => {
    travel = 0;
  });
  canvas.addEventListener(
    'click',
    (e) => {
      if (active() && travel >= 4) e.stopImmediatePropagation();
    },
    true,
  );
  gestures(
    canvas,
    {
      pageScroll: true,
      drag(dx, dy) {
        travel += Math.hypot(dx, dy);
        if (travel < 4) return;
        const scale =
          125 / (Math.min(canvas.clientWidth, canvas.clientHeight) * (camera.zoom ?? 1));
        move(-dx * scale, dy * scale, 1, true);
      },
      zoom(_, factor) {
        travel = 5;
        move(0, 0, factor, true);
      },
      reset: home,
    },
    active,
  );
}

function bindButtons(
  turn: HTMLElement,
  canvas: HTMLCanvasElement,
  actions: Record<string, () => void>,
) {
  for (const [key, label, text] of [
    ['ArrowLeft', 'Rotate globe west', '←'],
    ['ArrowUp', 'Rotate globe north', '↑'],
    ['ArrowDown', 'Rotate globe south', '↓'],
    ['ArrowRight', 'Rotate globe east', '→'],
    ['-', 'Zoom globe out', '−'],
    ['+', 'Zoom globe in', '+'],
    ['Home', 'Recenter', '◎'],
  ] as const) {
    const button = element('button', { type: 'button', 'aria-label': label, title: label }, text);
    button.onclick = () => actions[key]?.();
    turn.append(button);
  }
  canvas.addEventListener('keydown', (e) => {
    if (turn.hidden === true || !Object.hasOwn(actions, e.key === '=' ? '+' : e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    actions[e.key === '=' ? '+' : e.key]?.();
  });
}
