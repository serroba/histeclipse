import type { Matrix3 } from '../../astro/matrix';
import type { DepthStar } from '../../data/figureDepths';
import type { SkyLook } from '../../state/viewState';
import { takeSky } from '../../ui/skyDeparture';
import type { NeighbourPose, StarTrack } from '../../ui/starArrival';
import { approachCamera, ease, skyCamera, type Move } from './figureCamera';

interface Travel {
  enter: () => void;
  back: (leave: () => void) => void;
  /** Out to the view under it, where no way back to the sky was flown. */
  fade: (leave: () => void) => void;
  track: (star: DepthStar) => StarTrack;
  move: () => Move | undefined;
  cancel: () => void;
  dispose: () => void;
}

function followStar(
  dialog: HTMLDialogElement,
  field: HTMLElement,
  star: DepthStar,
  draw: () => void,
  place: (motion: Move) => void,
  run: (duration: number, paint: (t: number) => void, done: () => void) => void,
): StarTrack {
  let at = 0,
    limb = 0;
  function approach(t: number, radius: number, pose?: NeighbourPose) {
    if (!dialog.isConnected) return;
    const centre = { x: dialog.clientWidth / 2, y: dialog.clientHeight / 2 };
    place(approachCamera(star, t, pose ?? centre, pose));
    dialog.classList.add('in-flight');
    dialog.style.setProperty('--context', String(1 - ease(t / 0.14)));
    field.style.setProperty('--disc', String(radius * 2) + 'px');
  }
  return {
    draw(t, radius, tint) {
      if (tint !== undefined) field.style.setProperty('--destination', tint);
      at = t;
      limb = radius;
      approach(t, radius);
      draw();
    },
    returnToFigure(pose) {
      if (!dialog.isConnected) return;

      run(
        1250 * at,
        (t) => {
          approach(at * (1 - t), pose ? 5 : 4 + (limb - 4) * (1 - t) ** 8, pose);
        },
        draw,
      );
    },
  };
}
/** One flight at a time, drawn at every frame; `reset` puts everything back once it is over. */
function flights(draw: () => void, reset: () => void) {
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    reset();
  }
  function run(duration: number, paint: (t: number) => void, done: () => void) {
    cancelAnimationFrame(frame);
    if (duration === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stop();
      done();
      return;
    }
    const start = performance.now();
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      paint(t);
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        stop();
        done();
      }
    }
    tick(start);
  }
  return { run, stop, flying: () => frame !== 0 };
}

export function figureTravel(
  dialog: HTMLDialogElement,
  field: HTMLElement,
  horizon: Matrix3,
  look: SkyLook,
  draw: () => void,
): Travel {
  const sky = takeSky(dialog.ownerDocument);
  let move: Move | undefined;
  /** How much of the way from the sky is behind: 1 among the stars, 0 once back. */
  let along = 1;
  function setMove(motion: Move) {
    move = motion;
  }

  const { run, stop, flying } = flights(draw, () => {
    move = undefined;
    dialog.style.removeProperty('opacity');
    dialog.style.removeProperty('--context');
    field.style.removeProperty('--disc');
    dialog.classList.remove('in-flight');
    sky?.release();
  });
  function fromSky(t: number) {
    along = t;
    if (sky) move = skyCamera(sky, horizon, look, ease(t));
    dialog.style.opacity = String(ease(t / 0.45));
  }
  return {
    enter() {
      if (sky) run(850, fromSky, draw);
    },
    back(leave) {
      sky?.restore();
      // Asked for on the way in, or again on the way back, it goes on from where it is.
      const from = sky ? along : 0;
      run(
        750 * from,
        (t) => {
          fromSky(from * (1 - t));
        },
        leave,
      );
    },
    fade(leave) {
      const from = along;
      run(
        340 * from,
        (t) => {
          along = from * (1 - t);
          dialog.style.opacity = String(ease(along));
        },
        leave,
      );
    },
    track(star) {
      along = 1;
      return followStar(dialog, field, star, draw, setMove, run);
    },
    move: () => move,
    cancel() {
      if (flying()) {
        stop();
        along = 1;
        draw();
      }
    },
    dispose: stop,
  };
}
