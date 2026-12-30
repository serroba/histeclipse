/** A journey on the explorer's camera. Paths are projected after the globe draws,
 * including when a reader takes the camera and the journey clock is paused. */
import { type Group, type PerspectiveCamera, MathUtils, Quaternion, Vector3 } from 'three';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { equatorial, KM_PER_MLY } from '../../globe/galaxyProjection';
import { vectorToGeo } from '../../globe/geo';
import type { Globe } from '../../globe/globe';
import type { LayerCore, GlobeLayer } from '../../globe/layerHost';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { element } from '../../ui/dom';
import { APPROACH_SHARE, COALESCENCE, directionOf, journeyParts, remainingYears } from './journey';
import { toScene } from './journeyScene';
import type { Trip } from './trips';

const RADII = KM_PER_MLY / 1e6 / EARTH_RADIUS_KM;
type Draw = (host: LayerCore) => void;
export type FlightLayer = GlobeLayer<{ place: Draw; draw: Draw } | null>;

export function flightLayer(host: LayerCore): FlightLayer {
  let draw: Draw | undefined;
  host.afterRender(() => draw?.(host));
  return {
    update(frame) {
      draw = frame?.draw;
      frame?.place(host);
      host.requestRender();
    },
  };
}

export interface Explorer {
  layer: FlightLayer;
  globe: Pick<Globe, 'setCamera'>;
}

/** For the identified host use the catalogue's J2000 frame. The southern
 * timing solution for GW150914 is illustrative throughout. */
function directions(host: LayerCore, trip: Trip, arrival: Group) {
  const { source } = trip;
  const scene = host.spaceToScene();
  const local = arrival.getWorldQuaternion(new Quaternion()).invert();
  const fromSky = (point: Vector3) =>
    scene ? new Vector3(...scene(point.toArray())).applyQuaternion(local).normalize() : point;
  const from =
    source && scene
      ? fromSky(equatorial(source.rightAscension, source.declination, 1))
      : toScene(directionOf(trip)).negate();
  const pole = fromSky(new Vector3(...J2000_TO_GALACTIC[2]));
  // Look across the flight, with the Galaxy tilted towards the reader.
  const across = pole.addScaledVector(from, -pole.dot(from)).normalize();
  return { from, across };
}

function cameraFor(host: LayerCore, trip: Trip, share: number, arrival: Group) {
  const { from, across } = directions(host, trip, arrival);
  const approach = MathUtils.smoothstep(share, 0.27, 0.94);
  const atEarth = new Vector3(...(trip.source ? [0.46, 0.72, 0.52] : [-0.1, 0.66, 0.75]));
  const eye = across.addScaledVector(from, 0.25).normalize().lerp(atEarth, approach).normalize();
  const distance = remainingYears(trip, share) * RADII;
  const settle = MathUtils.smoothstep(share, APPROACH_SHARE, 1);
  const framing = 4.1 + 1.15 * MathUtils.smoothstep(share, 0, 0.32);
  return {
    eye,
    distance: 4.7 + framing * distance * (1 - settle),
  };
}

/** After a drag or pinch, carry the reader's rotation and zoom along the route.
 * Ease both offsets away over the next second, or by the next stop if sooner. */
function guide(trip: Trip, arrival: Group, travel: number) {
  let scene: LayerCore | undefined;
  let offset: ((pose: ReturnType<typeof cameraFor>, ms: number) => void) | undefined;
  return {
    place(host: LayerCore, ms: number) {
      scene = host;
      const pose = cameraFor(host, trip, Math.min(1, ms / travel), arrival);
      offset?.(pose, ms);
      return { target: vectorToGeo(pose.eye.toArray()), distance: pose.distance };
    },
    reset() {
      offset = undefined;
    },
    resume(ms: number | null, to: number) {
      if (ms === null || !scene || Math.min(travel, ms) === to) return;
      const start = Math.min(travel, ms);
      const eye = arrival.worldToLocal(scene.camera.position.clone());
      const route = cameraFor(scene, trip, start / travel, arrival);
      const ratio = eye.length() / route.distance;
      if (ratio === 0) return;
      const turn = new Quaternion().setFromUnitVectors(route.eye, eye.normalize());
      const duration = Math.min(1200, Math.abs(to - start));
      offset = (pose, now) => {
        const weight = 1 - MathUtils.smoothstep(Math.abs(now - start), 0, duration);
        pose.eye.applyQuaternion(new Quaternion().slerp(turn, weight));
        pose.distance *= ratio ** weight;
        if (weight === 0) offset = undefined;
      };
    },
  };
}

function caption(trip: Trip) {
  const distance = trip.lightYears >= 1e9 ? '1.3 billion' : '130 million';
  const title = element('strong');
  const scale = element('span', { class: 'origin-scale' }, 'Slowed model · Ripples exaggerated');
  const date = element(
    'span',
    {},
    trip.source
      ? '17 August 2017 · Virgo, Livingston, Hanford'
      : '14 September 2015 · Livingston, Hanford',
  );
  const root = element(
    'div',
    { class: 'flight-caption' },
    title,
    scale,
    date,
    element(
      'span',
      {},
      trip.source ? 'From NGC 4993 · Southern sky' : 'Southern sky · Host galaxy unknown',
    ),
    element(
      'span',
      {},
      trip.source
        ? `About ${distance} light-years away`
        : `One possible path · About ${distance} light-years`,
    ),
    element(
      'span',
      {},
      `About ${(trip.lightYears / 100000).toLocaleString('en-GB')} times the width of the Milky Way`,
    ),
  );
  return {
    root,
    show(share: number, fromGlow: boolean) {
      const detail = fromGlow
        ? 'Following the gravitational wave'
        : 'Slowed model · Ripples exaggerated';
      if (scale.textContent !== detail) scale.textContent = detail;
      const name =
        share < 0.1
          ? trip.source
            ? 'Two neutron stars merge'
            : 'Two black holes merge'
          : share < 0.36
            ? 'Between galaxies'
            : share < 0.72
              ? 'Through the Milky Way'
              : share < APPROACH_SHARE
                ? 'Through the Solar System'
                : 'Arrival at Earth';
      date.hidden = share < APPROACH_SHARE;
      const label = fromGlow ? 'Leaving the kilonova' : name;
      if (title.textContent !== label) title.textContent = label;
      root.classList.toggle('brief', share > 0.28);
    },
  };
}

function trace(
  host: LayerCore,
  track: HTMLElement,
  trip: Trip,
  share: number,
  arrival: Group,
  home: HTMLElement,
  site: HTMLElement,
) {
  home.hidden = site.hidden = true;
  const { camera, container } = host;
  const earth = {
    position: arrival.getWorldPosition(new Vector3()),
    rotation: arrival.getWorldQuaternion(new Quaternion()),
  };
  const direction = directions(host, trip, arrival).from.applyQuaternion(earth.rotation);
  const point = direction.multiplyScalar(remainingYears(trip, share) * RADII).add(earth.position);
  const end = earth.position.clone().project(camera);
  if (point.clone().applyMatrix4(camera.matrixWorldInverse).z >= 0) {
    track.hidden = true;
    return;
  }
  const start = point.project(camera);
  const w = container.clientWidth / 2;
  const h = container.clientHeight / 2;
  const x = (end.x - start.x) * w;
  const y = (start.y - end.y) * h;
  const length = Math.hypot(x, y);
  track.hidden = length < 3 || length > Math.max(w, h) * 5;
  if (!track.hidden && share < 0.35) {
    home.hidden = false;
    home.style.transform = `translate(${String((1 + end.x) * w + 15)}px,${String((1 - end.y) * h - 10)}px)`;
    site.hidden = false;
    site.textContent = share > 0.055 ? 'Wavefront' : (trip.source?.galaxy ?? 'Possible direction');
    site.style.transform = `translate(${String((1 + start.x) * w)}px,${String((1 - start.y) * h + (y < 0 ? 43 : -57))}px) translateX(-50%)`;
  }
  track.style.transform = `translate(${String((1 + start.x) * w)}px,${String((1 - start.y) * h)}px) rotate(${String(Math.atan2(y, x))}rad)`;
  track.style.width = String(length) + 'px';
  track.style.setProperty('--ripple', String((share * 30) % 1));
  track.classList.toggle('departing', share < 0.055);
  return start;
}

interface WaveFlight {
  readonly origin: Vector3 | undefined;
  show(ms: number | null, fromGlow?: boolean): void;
  resume(to?: number): void;
  reset(): void;
  dispose(): void;
}

export function waveFlight(
  host: HTMLElement,
  trip: Trip,
  arrival: Group,
  explorer: Explorer,
): WaveFlight {
  const heading = caption(trip);
  const track = element(
    'div',
    { class: 'flight-track', 'aria-hidden': 'true', 'data-known': String(trip.source !== null) },
    element('i'),
    element('i'),
    element('i'),
  );
  const home = element('span', { class: 'flight-home' }, 'Milky Way');
  const site = element(
    'span',
    { class: 'flight-site' },
    trip.source?.galaxy ?? 'Possible direction',
  );
  const root = element(
    'div',
    { class: 'wave-flight', hidden: '' },
    heading.root,
    track,
    home,
    site,
  );
  host.append(root);
  const { travel } = journeyParts(trip);
  const camera = guide(trip, arrival, travel);
  let origin: Vector3 | undefined;
  let last: number | null = null;
  let leaving = false;
  function show(ms: number | null, fromGlow = false) {
    if (ms === last && leaving === fromGlow) return;
    leaving = fromGlow;
    const atEarth = last !== null && last >= travel;
    last = ms;
    root.hidden = ms === null;
    if (ms === null) {
      arrival.removeFromParent();
      explorer.layer.update(null);
      return;
    }
    const share = Math.min(1, ms / travel);
    arrival.visible = share > APPROACH_SHARE;
    track.style.opacity =
      share === 0 ? '' : String(1 - MathUtils.smoothstep(share, APPROACH_SHARE, 0.972));
    track.hidden = share === 1;
    heading.show(share, fromGlow);
    explorer.layer.update({
      place(scene) {
        if (!arrival.parent || arrival.parent.type === 'Scene') scene.onEarth.add(arrival);
        if (!atEarth || share < 1) explorer.globe.setCamera(camera.place(scene, ms), 'instant');
      },
      draw(scene) {
        if (share < 1) origin = trace(scene, track, trip, share, arrival, home, site);
        else home.hidden = site.hidden = true;
      },
    });
  }
  return {
    show,
    get origin() {
      return origin;
    },
    resume(to = travel) {
      camera.resume(last, Math.max(0, to));
    },
    reset() {
      camera.reset();
    },
    dispose() {
      show(null);
      root.remove();
    },
  };
}

/** Pull the 3D close-up back towards the source projected by the explorer.
 * The ordinary story camera keeps its own orbit, zoom and panel insets. */
export function departure(
  host: HTMLElement,
  camera: PerspectiveCamera,
  flight: WaveFlight,
  ms: number,
  fromGlow = false,
): PerspectiveCamera {
  const progress = MathUtils.smoothstep(ms, COALESCENCE, 0);
  const wide = camera.clone();
  const frame = camera.view;
  const point = flight.origin;
  if (frame && point) {
    const { fullWidth: w, fullHeight: h, offsetY } = frame;
    wide.setViewOffset(
      w,
      h,
      (-point.x * w * progress) / 2,
      MathUtils.lerp(offsetY, (point.y * h) / 2, progress),
      w,
      h,
    );
  }
  wide.position.multiplyScalar((fromGlow ? 1 : 0.88) * 28 ** progress);
  wide.far = wide.position.length() + 12;
  wide.updateProjectionMatrix();
  host.style.setProperty('--departure', String(MathUtils.smoothstep(progress, 0.45, 1)));
  return wide;
}
