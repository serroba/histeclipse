import { element } from '../../ui/dom';
import { action } from './journeyEvidence';
import { GALAXIES, REVEAL, type JourneyMoment } from './journeyTime';
import { smooth } from './pullback';
import { bindVolume } from './volumeControls';
import { volumeRenderer, type VolumeRenderer } from './volumeRenderer';
import { frameAt, home, loadVolume, pick, type Frame, type Pose } from './volumeTracks';
import './webExplorer.css';

export interface Explorer {
  readonly presentWidth: number;
  paint(m: JourneyMoment, visible: boolean): { width: number; alpha: number };
  dispose(): void;
}

function limit(width: number) {
  return Math.max(1.18, Math.min(12, width));
}

function crop(width: number, pose: Pose) {
  return limit((pose.locked ?? width) * pose.zoom);
}

// Match the guided crop on entry. The map camera takes over the zoom
// at the present while the target eases back to the volume centre.
export function framing(m: JourneyMoment, pose: Pose): { width: number; amount: number } {
  const amount = smooth(GALAXIES - 1.5, GALAXIES, m.t) * (1 - smooth(REVEAL, REVEAL + 1.8, m.t));
  const width = m.pullback
    ? m.boxWidth
    : m.boxWidth + (crop(m.boxWidth, pose) - m.boxWidth) * amount;
  return { width, amount };
}

function toolbar(pose: Pose, redraw: () => void, reset: () => void) {
  const message = element('span');
  const follow = action('Follow space', () => {
    // Resume expansion from the same field of view, even after a long scrub.
    pose.zoom = crop(current, pose) / current;
    pose.locked = pose.locked === null ? current : null;
    redraw();
  });
  const back = action('Reset view', reset);
  const root = element('div', { class: 'web-tools' }, message, follow, back);
  let current = 1;
  root.hidden = true;
  return {
    root,
    zoom: (factor: number) => {
      pose.zoom = limit(crop(current, pose) * factor) / (pose.locked ?? current);
      redraw();
    },
    update(m: JourneyMoment, active: boolean) {
      current = m.boxWidth;
      root.hidden = !active;
      if (!active) return;
      back.hidden =
        pose.yaw === 0 &&
        pose.pitch === 0 &&
        pose.zoom === 1 &&
        pose.locked === null &&
        pose.target === null;
      follow.setAttribute('aria-pressed', String(pose.locked !== null));
      const hint =
        pose.target !== null
          ? 'Tracking one particle'
          : pose.locked !== null
            ? 'Moving with the expansion · Watch matter gather'
            : 'Drag to orbit · Scroll or pinch to zoom · Tap to follow matter';
      if (message.textContent !== hint) message.textContent = hint;
    },
  };
}

function navigation(canvas: HTMLCanvasElement, redraw: () => void, pause: () => void) {
  const pose = home();
  function reset() {
    Object.assign(pose, home());
    redraw();
  }
  const bar = toolbar(pose, redraw, reset);
  let current: { data: DataView; frame: Frame } | undefined;
  bindVolume(canvas, {
    pose,
    pause,
    redraw,
    zoom: bar.zoom,
    reset,
    focus(x, y) {
      if (!current) return;
      const r = canvas.getBoundingClientRect(),
        side = Math.max(r.width, r.height);
      const id = pick(
        current.data,
        current.frame,
        (x - r.left - r.width / 2) / side,
        (r.top + r.height / 2 - y) / side,
      );
      if (id !== null) {
        pose.target = id;
        redraw();
      }
    },
  });
  return {
    pose,
    bar,
    track(data: DataView, frame: Frame) {
      current = { data, frame };
    },
  };
}

export function webExplorer(
  field: HTMLElement,
  heading: HTMLElement,
  refresh: () => void,
  pause: () => void,
): Explorer {
  const canvas = element('canvas', {
    class: 'web-volume',
    tabindex: '0',
    'aria-label': 'Cosmic web in 3D. Arrow keys orbit, plus and minus zoom, Home resets the view.',
  });
  const nav = navigation(canvas, refresh, pause);
  heading.append(nav.bar.root);
  canvas.hidden = true;
  field.append(canvas);
  let volume: { data: DataView; renderer: VolumeRenderer } | undefined;
  let closed = false;
  let requested = false;
  function fallback() {
    volume?.renderer.dispose();
    volume = undefined;
    if (!closed) refresh();
  }
  canvas.addEventListener('webglcontextlost', fallback);
  function open() {
    requested = true;
    void loadVolume()
      .then((data) => {
        if (closed) return;
        volume = { data, renderer: volumeRenderer(canvas, data) };
        refresh();
      })
      .catch(fallback);
  }
  return {
    get presentWidth() {
      return volume ? crop(4, nav.pose) : 4;
    },
    paint(m, visible) {
      if (!requested && m.t >= 8 && visible) open();
      const alpha = volume && visible ? smooth(GALAXIES - 1.5, GALAXIES, m.t) : 0;
      const active = alpha === 1 && !m.pullback;
      field.toggleAttribute('data-tracking', active && nav.pose.target !== null);
      nav.bar.update(m, active);
      canvas.hidden = alpha === 0;
      canvas.tabIndex = active ? 0 : -1;
      canvas.style.pointerEvents = active ? 'auto' : 'none';
      if (!volume || alpha === 0) return { width: m.boxWidth, alpha: 0 };
      const { width, amount } = framing(m, nav.pose);
      const frame = frameAt(volume.data, m.scale, nav.pose, width, amount);
      nav.track(volume.data, frame);
      canvas.style.opacity = String(alpha);
      volume.renderer.draw(frame, m.scale);
      return { width, alpha };
    },
    dispose() {
      closed = true;
      canvas.removeEventListener('webglcontextlost', fallback);
      volume?.renderer.dispose();
      canvas.remove();
      field.removeAttribute('data-tracking');
      nav.bar.root.remove();
    },
  };
}
