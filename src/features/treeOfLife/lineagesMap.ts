/**
 * Life through time's map of the moment (#358): the elevation map of the 5 million years shown,
 * coloured, with the genera living then where their finds lay, and every site of the picked one
 * faint. Also which genus is under a point of it. Drawn on a 2D canvas.
 */

import { paint } from '../../atlas/relief';
import { isWithin, sitesAt, type Place } from '../../data/lineages';
import { elementAt } from '../../util/arrays';
import { colourOf, fit, NEAR, type Moment } from './lineagesTree';

/** The elevation maps' step and reach (Ma), as `public/data/paleodem/` holds them. */
const MAP_STEP_MA = 5;
const MAP_REACH_MA = 540;

export interface MomentMap {
  /** Show the elevation map of the step `ma` is in, once it has loaded. */
  load(ma: number): void;
  /** Forget the map shown, for a new group. */
  reset(): void;
  draw(moment: Moment): void;
  /** The living genus at a point of the map, if one is near enough. */
  genusAt(moment: Moment, x: number, y: number): { index: number; site: number } | undefined;
}

export function createMomentMap(
  canvas: HTMLCanvasElement,
  /** The elevation map's url for a moment (Ma, a multiple of 5 up to 540). */
  floorUrl: (ma: number) => string,
  /** A map has loaded: draw it. */
  loaded: () => void,
): MomentMap {
  /** The maps of each moment, coloured, as they load; and the step shown. */
  const maps = new Map<number, Promise<HTMLCanvasElement>>();
  let image: HTMLCanvasElement | null = null;
  let step = -1;

  let previous: Moment | undefined;
  let size = '';
  return {
    load(ma) {
      const wanted = Math.min(
        MAP_REACH_MA,
        Math.max(0, Math.round(ma / MAP_STEP_MA) * MAP_STEP_MA),
      );
      if (wanted === step) return;
      previous = undefined;
      step = wanted;
      image = null;
      let made = maps.get(wanted);
      if (made === undefined) {
        made = paint(floorUrl(wanted), 720, 360);
        made.catch(() => maps.delete(wanted));
        maps.set(wanted, made);
      }
      made.then(
        (painted) => {
          if (step !== wanted) return;
          previous = undefined;
          image = painted;
          loaded();
        },
        () => {
          // Keep the sites without showing the wrong geography.
        },
      );
    },
    reset() {
      previous = undefined;
      step = -1;
      image = null;
    },
    draw(moment) {
      const context = fit(canvas);
      if (context === null) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const nextSize = [width, height, canvas.width, canvas.height, window.devicePixelRatio].join(
        ':',
      );
      if (size === nextSize && previous && sameSites(previous, moment)) return;
      previous = moment;
      size = nextSize;
      context.fillStyle = '#0a1428';
      context.fillRect(0, 0, width, height);
      if (image !== null) context.drawImage(image, 0, 0, width, height);
      drawSites(context, moment, coordinates(canvas));
    },
    genusAt({ data, at, living }, x, y) {
      let best: { index: number; site: number } | undefined;
      let nearest = NEAR;
      const xy = coordinates(canvas);
      for (const index of living) {
        const { track } = elementAt(data.lineages.nodes, index);
        for (const site of sitesAt(track, at, data.lineages.stepMa).sites) {
          const [dx, dy] = xy(site);
          const away = Math.hypot(dx - x, dy - y);
          if (away < nearest) {
            nearest = away;
            best = { index, site: track.indexOf(site) };
          }
        }
      }
      return best;
    },
  };
}

/** Every site of the picked genus, faint; then where each living genus was found. */
function drawSites(
  context: CanvasRenderingContext2D,
  { data, at, picked, living, site: selected }: Moment,
  xy: (place: Place) => readonly [number, number],
): void {
  // Every site the picked genus was found at, faint, each where its plate carried it then.
  const node = picked >= 0 ? elementAt(data.lineages.nodes, picked) : null;
  if (node !== null) {
    context.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (const site of node.track) {
      const [x, y] = xy(site);
      context.beginPath();
      context.arc(x, y, 1.6, 0, 2 * Math.PI);
      context.fill();
    }
  }
  const chosenSite = selected === undefined ? undefined : node?.track[selected];
  for (const index of living) {
    const { sites, found } = sitesAt(
      elementAt(data.lineages.nodes, index).track,
      at,
      data.lineages.stepMa,
    );
    const dimmed = picked >= 0 && !isWithin(data.lineages, index, picked);
    const colour = dimmed ? 'rgba(70, 85, 115, 0.8)' : colourOf(data, index);
    for (const site of sites) {
      const [x, y] = xy(site);
      context.beginPath();
      context.arc(x, y, index === picked ? 4.5 : found ? 2.4 : 2, 0, 2 * Math.PI);
      // Found in this step: filled. Not found then: a ring where it was last found.
      if (found) {
        context.fillStyle = colour;
        context.fill();
      } else {
        context.lineWidth = 1;
        context.strokeStyle = colour;
        context.stroke();
      }
      if (index === picked) {
        outline(context, found && chosenSite === site);
      }
    }
  }
}

function outline(context: CanvasRenderingContext2D, chosen: boolean): void {
  context.lineWidth = chosen ? 3 : 1.5;
  context.strokeStyle = chosen ? '#ffc53d' : '#ffffff';
  context.stroke();
}

/** Within a fossil interval only changes in membership or selection move the markers. */
function sameSites(a: Moment, b: Moment): boolean {
  const step = a.data.lineages.stepMa;
  return (
    a.data === b.data &&
    a.picked === b.picked &&
    a.site === b.site &&
    Math.round(a.at / step) === Math.round(b.at / step) &&
    a.living.length === b.living.length &&
    a.living.every((index, i) => index === b.living[i])
  );
}

function coordinates(canvas: HTMLCanvasElement) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  return (place: Place): readonly [number, number] => [
    ((place.longitude + 180) / 360) * width,
    ((90 - place.latitude) / 180) * height,
  ];
}
