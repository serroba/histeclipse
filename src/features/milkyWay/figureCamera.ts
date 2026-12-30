import { Matrix4, Quaternion, Vector3 } from 'three';
import { apply, transpose, type Matrix3 } from '../../astro/matrix';
import type { SkyLook } from '../../state/viewState';
import { lookDirection } from '../../sky/look';
import { projectionFrame, widestFov } from '../../sky/projection';
import type { NeighbourPose } from '../../ui/starArrival';
import type { SkyDeparture } from '../../ui/skyDeparture';
import type { DepthStar } from '../../data/figureDepths';
import type { FigureFrame, Spot } from './figureProjection';

export type Move = (frame: FigureFrame, box: DOMRect) => void;

export function ease(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

// Match the horizon, field of view and inset sky centre before reframing the figure.
export function skyCamera(sky: SkyDeparture, horizon: Matrix3, look: SkyLook, t: number): Move {
  const { width, height, left, top } = sky.box;
  const fov = Math.min(look.fov, widestFov(width, height));
  const field = projectionFrame(fov, width, height, sky.top, sky.bottom);
  const forward = new Vector3(
    ...apply(
      transpose(horizon),
      lookDirection({ ...look, altitude: Math.min(89.9, look.altitude) }),
    ),
  );
  const back = forward.negate();
  const right = new Vector3(...horizon[2]).cross(back).normalize();
  const up = back.clone().cross(right);
  const orientation = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(right, up, back).invert(),
  );
  return (frame, box) => {
    const end = new Quaternion().setFromRotationMatrix(frame.view);
    frame.view.makeRotationFromQuaternion(orientation.clone().slerp(end, t));
    const scale = (field.scaleX * width) / 2;
    frame.scale = scale * (frame.scale / scale) ** t;
    frame.offset.x = t * frame.offset.x + (1 - t) * (left + width / 2 - box.left);
    frame.offset.y =
      t * frame.offset.y + (1 - t) * (top + (height * (1 - field.shiftY)) / 2 - box.top);
  };
}

// Turn toward the chosen star along the shortest arc, then move the observer
// along that ray. Keep a small stand-off so projection never divides by zero.
export function approachCamera(
  star: DepthStar,
  t: number,
  centre: Spot,
  nearby?: NeighbourPose,
): Move {
  return (frame, box) => {
    const aim = ease(nearby ? t : t / 0.34);
    const travel = ease(t);
    const target = new Vector3(...star.position);
    const start = target.clone().applyMatrix4(frame.view);
    const turn = new Quaternion().setFromUnitVectors(
      start.clone().normalize(),
      new Vector3(0, 0, -1),
    );
    const eye = new Vector3().setFromMatrixPosition(frame.view.clone().invert());
    eye.lerp(target, travel * 0.99999);
    const rotate = new Quaternion()
      .slerp(turn, aim)
      .multiply(new Quaternion().setFromRotationMatrix(frame.view));
    if (nearby) {
      // Interpolate the bearing and distance separately. A straight line between
      // opposite viewpoints would pass through the star and lose the target.
      const distance = start.length() * (nearby.lightYears / start.length()) ** travel;
      const ray = start.normalize().applyQuaternion(new Quaternion().slerp(turn, aim));
      rotate.slerp(nearby.rotation, travel);
      eye.copy(target).addScaledVector(ray.applyQuaternion(rotate.clone().invert()), -distance);
    }
    frame.view.makeRotationFromQuaternion(rotate).setPosition(eye.negate().applyQuaternion(rotate));
    frame.offset.x += aim * (centre.x - box.left - frame.offset.x);
    frame.offset.y += aim * (centre.y - box.top - frame.offset.y);
    frame.scale *= ((nearby?.scale ?? box.height * 1.45) / frame.scale) ** aim;
    frame.stereo *= 1 - aim;
    frame.step += ((nearby ? 1 : 0) - frame.step) * travel;
    frame.grouped = false;
  };
}
