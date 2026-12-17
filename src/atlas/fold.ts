import { paintBend, parallel, type Bend } from './projection';
import type { RecordPin } from './world';

export interface Fold {
  cancel: () => void;
  start: (
    terrain: HTMLCanvasElement,
    longitude: number,
    pin: RecordPin | undefined,
    done?: () => void,
    anchor?: { zoom: number; latitude: number },
  ) => void;
}

function framePainter(
  canvas: HTMLCanvasElement,
  terrain: HTMLCanvasElement,
  longitude: number,
  pin: RecordPin | undefined,
  anchor?: { zoom: number; latitude: number },
) {
  const ctx = canvas.getContext('2d');
  const source = terrain.getContext('2d')?.getImageData(0, 0, terrain.width, terrain.height);
  if (!ctx || !source) return null;
  const target = ctx.createImageData(canvas.width, canvas.height);
  return (flat: number) => {
    const bend = paintBend(source, target, longitude, flat, anchor);
    ctx.putImageData(target, 0, 0);
    if (pin) beacon(ctx, bend, pin);
  };
}

function beacon(ctx: CanvasRenderingContext2D, bend: Bend, pin: RecordPin): void {
  const { y } = parallel(bend, pin.point.latitude);
  const x = bend.width / 2;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = pin.lineage === true ? '#84edff' : '#ffc568';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.font = '600 13px system-ui';
  ctx.textAlign = 'center';
  const labelY = y < 52 ? y + 34 : y - 28;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#07101c';
  ctx.strokeText(pin.name, x, labelY, bend.width - 32);
  ctx.fillStyle = '#fff';
  ctx.fillText(pin.name, x, labelY, bend.width - 32);
}

export function createFold(stage: HTMLElement): Fold {
  const canvas = document.createElement('canvas');
  canvas.className = 'atlas-fold';
  canvas.setAttribute('aria-hidden', 'true');
  let request = 0;
  let slow = false;
  let progress = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function cancel(): void {
    cancelAnimationFrame(request);
    canvas.remove();
  }
  function start(
    terrain: HTMLCanvasElement,
    longitude: number,
    pin: RecordPin | undefined,
    done?: () => void,
    anchor?: { zoom: number; latitude: number },
  ): void {
    const from = canvas.isConnected ? progress : done ? 1 : 0;
    cancel();
    if (reduced.matches || slow || !stage.clientWidth || !stage.clientHeight) {
      done?.();
      return;
    }
    const scale = Math.min(1, 800 / stage.clientWidth, 520 / stage.clientHeight);
    canvas.width = Math.round(stage.clientWidth * scale);
    canvas.height = Math.round(stage.clientHeight * scale);
    const draw = framePainter(canvas, terrain, longitude, pin, anchor);
    if (!draw) {
      done?.();
      return;
    }
    stage.append(canvas);
    const began = performance.now();
    let previous = began;
    function tick(now: number): void {
      const step = (now - began) / 620;
      progress = done ? Math.max(0, from - step) : Math.min(1, from + step);
      if (now - previous > 100) slow = true;
      previous = now;
      if (slow || reduced.matches || progress === (done ? 0 : 1)) {
        cancel();
        done?.();
        return;
      }
      draw?.(progress * progress * (3 - 2 * progress));
      request = requestAnimationFrame(tick);
    }
    tick(began);
  }
  return { start, cancel };
}
