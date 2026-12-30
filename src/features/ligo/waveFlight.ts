/** A journey on the explorer's camera. Paths are projected after the globe draws,
 * including when a reader takes the camera and the journey clock is paused. */
import { type Group, Quaternion, Vector3 } from 'three';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { equatorial, KM_PER_MLY } from '../../globe/galaxyProjection';
import { vectorToGeo } from '../../globe/geo';
import type { Globe } from '../../globe/globe';
import type { LayerCore, GlobeLayer } from '../../globe/layerHost';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { element } from '../../ui/dom';
import { directionOf, journeyParts, remainingYears } from './journey';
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
  const approach = Math.min(1, Math.max(0, (share - 0.58) / 0.4));
  const atEarth = new Vector3(...(trip.source ? [0.46, 0.72, 0.52] : [-0.1, 0.66, 0.75]));
  const eye = across
    .addScaledVector(from, 0.25)
    .normalize()
    .lerp(atEarth, approach * approach * (3 - 2 * approach))
    .normalize();
  const distance = remainingYears(trip, share) * RADII;
  const settle = Math.min(1, Math.max(0, (share - 0.9) / 0.1));
  return {
    target: vectorToGeo(eye.toArray()),
    distance: 4.7 + (4.1 + 1.15 * Math.min(1, share / 0.35)) * distance * (1 - settle),
  };
}

function caption(trip: Trip) {
  const distance = trip.lightYears >= 1e9 ? '1.3 billion' : '130 million';
  const title = element('strong');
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
    show(share: number) {
      const name =
        share < 0.15
          ? trip.source
            ? 'Two neutron stars merge'
            : 'Two black holes merge'
          : share < 0.45
            ? 'Between galaxies'
            : share < 0.73
              ? 'Through the Milky Way'
              : share < 0.92
                ? 'Through the Solar System'
                : 'Arrival at Earth';
      date.hidden = share < 0.92;
      if (title.textContent !== name) title.textContent = name;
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
  if (!track.hidden && share < 0.44) {
    home.hidden = false;
    home.style.transform = `translate(${String((1 + end.x) * w + 15)}px,${String((1 - end.y) * h - 10)}px)`;
    site.hidden = false;
    site.textContent = share > 0.11 ? 'Wavefront' : (trip.source?.galaxy ?? 'Possible direction');
    site.style.transform = `translate(${String((1 + start.x) * w)}px,${String((1 - start.y) * h + (y < 0 ? 43 : -57))}px) translateX(-50%)`;
  }
  track.style.transform = `translate(${String((1 + start.x) * w)}px,${String((1 - start.y) * h)}px) rotate(${String(Math.atan2(y, x))}rad)`;
  track.style.width = String(length) + 'px';
  track.style.setProperty('--ripple', String((share * 30) % 1));
  track.classList.toggle('departing', share < 0.11);
}

export function waveFlight(
  host: HTMLElement,
  trip: Trip,
  arrival: Group,
  explorer: Explorer,
): { show(ms: number | null): void; dispose(): void } {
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
  let last: number | null = null;
  function show(ms: number | null) {
    if (ms === last) return;
    const atEarth = last !== null && last >= travel;
    last = ms;
    root.hidden = ms === null;
    if (ms === null) {
      arrival.removeFromParent();
      explorer.layer.update(null);
      return;
    }
    const share = Math.min(1, ms / travel);
    arrival.visible = share === 1;
    track.hidden = share === 1;
    heading.show(share);
    explorer.layer.update({
      place(scene) {
        if (!arrival.parent || arrival.parent.type === 'Scene') scene.onEarth.add(arrival);
        if (!atEarth || share < 1)
          explorer.globe.setCamera(cameraFor(scene, trip, share, arrival), 'instant');
      },
      draw(scene) {
        if (share < 1) trace(scene, track, trip, share, arrival, home, site);
        else home.hidden = site.hidden = true;
      },
    });
  }
  return {
    show,
    dispose() {
      show(null);
      root.remove();
    },
  };
}
