/**
 * A ray of light followed on its way to us through the expanding universe: drawn in space round
 * home (`lightSky.ts`), told of in the corner (`lightStory.ts`), and moved on by the universe's
 * clock. Its address is the light's source: `cosmos=jades-gs-z14-0`.
 */

import { TODAY } from '../../../astro/expansion';
import { loadLandmarks, retryUniverse } from '../../../data/scientificSources';
import { cosmicAgeParam } from '../../../deepTime/cosmicTime';
import type { Projection } from '../../../globe/galaxyProjection';
import type { ViewState } from '../../../state/viewState';
import { followsLight, GALAXY_VIEW } from '../../../state/slices/display';
import type { Matrix3 } from '../../../astro/matrix';
import { element } from '../../../ui/dom';
import type { FeatureContext } from '../../feature';
import type { Landmark } from '../distantReading';
import { observable } from '../observable';
import { left, lightAt, OLDEST_LIGHT, type LightSource, type Spacing } from './lightAt';
import { lightCamera, lightFromWhere } from './lightCamera';
import { paintLight } from './lightSky';
import { lightStory } from './lightStory';

type Context = FeatureContext<'camera' | 'cards'>;

/** The measured galaxies, asked for once a light is followed. */
function measuredGalaxies(
  context: Context,
  show: (state: readonly Landmark[] | 'loading' | (() => void)) => void,
  redraw: () => void,
) {
  let records: readonly Landmark[] | undefined;
  let asked = false;
  function ask(): void {
    asked = true;
    show('loading');
    void loadLandmarks(context.fetchJson, 'automatic').then(
      (data) => {
        records = data.records;
        show(records);
        redraw();
      },
      () => {
        show(() => {
          retryUniverse(context.fetchJson);
          ask();
        });
        redraw();
      },
    );
  }
  return (): readonly Landmark[] | undefined => {
    if (!asked) ask();
    return records;
  };
}

/** Whose light `key` names: null until it is known. One never measured is the oldest light. */
function sourceOf(key: string, records: readonly Landmark[] | undefined): LightSource | null {
  if (key === OLDEST_LIGHT.id) return OLDEST_LIGHT;
  if (records === undefined) return null;
  return records.find(({ id }) => id === key) ?? OLDEST_LIGHT;
}

/** A canvas as sharp as the screen, over the galaxies': theirs fades with them. */
function surface(beneath: HTMLCanvasElement) {
  const canvas = element('canvas', { class: 'light-sky', 'aria-hidden': 'true', hidden: '' });
  beneath.after(canvas);
  return {
    canvas,
    begin({ width, height }: Projection): CanvasRenderingContext2D | null {
      const sharp = Math.min(2, window.devicePixelRatio);
      const [w, h] = [Math.round(width * sharp), Math.round(height * sharp)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(sharp, 0, 0, sharp, 0, 0);
      ctx?.clearRect(0, 0, width, height);
      return ctx;
    },
  };
}

/** The story's buttons: each changes the address, and the view and the story follow it. */
function moves(
  context: Context,
  known: () => readonly Landmark[] | undefined,
  turned: () => Matrix3,
  select: (key: null) => void,
) {
  return {
    leave() {
      select(null);
    },
    choose(id: string) {
      const camera = lightCamera(id, turned());
      const source = sourceOf(id, known());
      context.change((state) => {
        // A nearer one's light had not left yet: to when it did.
        const early = source !== null && !left(source, state.ageGyr ?? TODAY);
        const ageGyr = early ? cosmicAgeParam(source.ageGyr) : state.ageGyr;
        return { ...state, ...GALAXY_VIEW, cosmos: id, ageGyr, camera };
      }, 'step');
      context.camera.setCamera(camera);
    },
    goTo(ageGyr: number) {
      context.change((state) => ({ ...state, ageGyr: cosmicAgeParam(ageGyr), epoch: null }));
    },
    space(spacing: Spacing) {
      context.change((state) => ({
        ...state,
        cosmicScale: spacing === 'today' ? ('comoving' as const) : ('physical' as const),
      }));
    },
  };
}

interface FollowedLight {
  /** Draws the light `key` names over the galaxies, from `rangeMly` away, and tells of it; puts it
   * all away when `key` names none. Whether one is followed. */
  draw(
    view: Projection,
    rangeMly: number,
    key: string | null,
    at: {
      readonly ageGyr: number;
      readonly observed: boolean;
      readonly cosmicScale: ViewState['cosmicScale'] | undefined;
    },
  ): boolean;
}

export function followedLight(
  context: Context,
  {
    root,
    notes,
    canvas,
    frame,
  }: Record<'root' | 'notes', HTMLElement> & { canvas: HTMLCanvasElement; frame: () => void },
  turned: () => Matrix3,
  select: (key: null) => void,
): FollowedLight {
  const sky = surface(canvas);
  const known = measuredGalaxies(
    context,
    (state) => {
      story.catalogue(state);
    },
    frame,
  );
  const story = lightStory(moves(context, known, turned, select));
  notes.append(story.root);
  return {
    draw(view, rangeMly, key, { ageGyr, observed, cosmicScale }) {
      const followed = followsLight(key);
      if (root.hasAttribute('data-follows-light') !== followed) {
        for (const part of [root, notes]) part.toggleAttribute('data-follows-light', followed);
        sky.canvas.hidden = !followed;
        story.root.hidden = !followed;
        notes.scrollTop = 0;
        // The room the story takes on a phone is the layout's to give (`shell/layout.ts`).
        root.dispatchEvent(new Event('science-resize', { bubbles: true }));
      }
      if (!followed || key === null) return false;
      const source = sourceOf(key, known());
      const spacing = cosmicScale === 'comoving' ? 'today' : 'true';
      const moment = lightAt(source ?? OLDEST_LIGHT, ageGyr, spacing);
      story.tell({ source, moment, spacing, observed });
      const ctx = sky.begin(view);
      if (!ctx) return true;
      observable(ctx, view, rangeMly, false);
      paintLight(ctx, view, rangeMly, lightFromWhere(key), source, moment);
      return true;
    },
  };
}
