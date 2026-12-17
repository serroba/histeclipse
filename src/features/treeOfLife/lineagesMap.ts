/**
 * Life through time's map of the moment (#358): the elevation map of the 5 million years shown,
 * coloured, with the genera living then where their finds lay, and every site of the picked one
 * faint. Also which genus is under a point of it. Drawn on a 2D canvas.
 */

import { coordinates, terrainPainter, type Camera, type Project } from './lineageWorld';
import { reliefCache } from './lineageRelief';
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
  camera: Camera,
  overlay?: (ctx: CanvasRenderingContext2D, project: Project) => void,
): MomentMap {
  /** The maps of each moment, coloured, as they load; and the step shown. */
  const maps = reliefCache();
  let image: HTMLCanvasElement | null = null;
  let step = -1;

  let previous: Moment | undefined;
  let size = '';
  const terrain = terrainPainter();
  return {
    load(ma) {
      const wanted = Math.min(
        MAP_REACH_MA,
        Math.max(0, Math.round(ma / MAP_STEP_MA) * MAP_STEP_MA),
      );
      if (wanted === step) return;
      previous = undefined;
      step = wanted;
      delete canvas.dataset['grid'];
      image = null;
      maps(floorUrl(wanted)).then(
        (painted) => {
          if (step !== wanted) return;
          previous = undefined;
          image = painted;
          canvas.dataset['grid'] = String(painted.width) + '×' + String(painted.height);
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
      const nextSize = [
        width,
        height,
        canvas.width,
        canvas.height,
        window.devicePixelRatio,
        camera.longitude,
        camera.flat,
        camera.crop?.x,
        camera.crop?.y,
        camera.crop?.zoom,
      ].join(':');
      if (size === nextSize && previous && sameSites(previous, moment)) return;
      previous = moment;
      size = nextSize;
      terrain(context, image, camera, width, height);
      const project = coordinates(width, height, camera);
      if (overlay) overlay(context, project);
      else drawSites(context, moment, project);
    },
    genusAt(moment, x, y) {
      return nearest(moment, x, y, coordinates(canvas.clientWidth, canvas.clientHeight, camera));
    },
  };
}

/** Every site of the picked genus, faint; then where each living genus was found. */
function drawSites(
  context: CanvasRenderingContext2D,
  { data, at, picked, living, site: selected }: Moment,
  xy: Project,
): void {
  // Every site the picked genus was found at, faint, each where its plate carried it then.
  const node = picked >= 0 ? elementAt(data.lineages.nodes, picked) : null;
  if (node) historySites(context, node.track, xy);
  const chosenSite = selected === undefined ? undefined : node?.track[selected];
  const order = paintOrder(living, picked);
  for (const index of order) {
    const { sites, found } = sitesAt(
      elementAt(data.lineages.nodes, index).track,
      at,
      data.lineages.stepMa,
    );
    const dimmed = picked >= 0 && !isWithin(data.lineages, index, picked);
    const colour = dimmed ? 'rgba(140, 163, 193, 0.74)' : colourOf(data, index);
    for (const site of sites) {
      const pixel = xy(site);
      if (!pixel) continue;
      const [x, y] = pixel;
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

function nearest({ data, at, living, picked }: Moment, x: number, y: number, xy: Project) {
  let best: { index: number; site: number } | undefined;
  let nearest = NEAR;

  for (const index of living) {
    const { track } = elementAt(data.lineages.nodes, index);
    for (const site of sitesAt(track, at, data.lineages.stepMa).sites) {
      const pixel = xy(site);
      if (!pixel) continue;
      const [dx, dy] = pixel;
      // The selected marker is painted on top. Its visible disc wins over denser sites below.
      const distance = Math.hypot(dx - x, dy - y);
      const away = index === picked && distance <= 4.5 ? distance - 5 : distance;
      if (away < nearest) {
        nearest = away;
        best = { index, site: track.indexOf(site) };
      }
    }
  }
  return best;
}

function historySites(context: CanvasRenderingContext2D, track: readonly Place[], xy: Project) {
  context.fillStyle = 'rgba(255, 217, 143, 0.85)';
  for (const site of track) {
    const pixel = xy(site);
    if (!pixel) continue;
    const [x, y] = pixel;
    context.beginPath();
    context.arc(x, y, 1.6, 0, 2 * Math.PI);
    context.fill();
  }
}

function paintOrder(living: readonly number[], picked: number) {
  const order = living.includes(picked) ? [...living.filter((i) => i !== picked), picked] : living;
  return order;
}
