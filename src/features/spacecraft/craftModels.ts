/**
 * The craft drawn as 3D models (#797, #863): every space telescope (`models/spaceScenes.ts`), in
 * the scene when the camera goes to it (#796). Each model is fetched when first wanted, in a chunk
 * of its own, so the page's start does not grow by them.
 */

import type { Object3D } from 'three';

import type { Body, ViewState } from '../../state/viewState';
import { SPACE_SCENES } from '../../models/spaceScenes';

/** A craft drawn in the scene when the camera is on it (#796). */
export interface SceneModel {
  /** Half its longest side, in metres: the camera's distance from it is in these. */
  readonly radius: number;
  /** The body it is about: the view speaks of it, and leaving the craft goes back to it. */
  readonly about: Body;
  /** Which way it is drawn pointing, and that this is a convention, for its story. */
  readonly pointing: string;
  /** How it was made, for its story. */
  readonly caption: string;
  /** Its parts, fetched the first time it is drawn. */
  readonly load: () => Promise<() => Object3D>;
}

/** The models for the scene, by GCAT id (#796, #863). */
const SCENE_MODELS: ReadonlyMap<string, SceneModel> = new Map(
  [...SPACE_SCENES.values()].map(({ craft, radius, about, pointing, build, card }) => [
    craft,
    { radius, about, pointing, caption: card.caption, load: build },
  ]),
);

/** The craft the camera can go to and see as a model, by GCAT id in either case. */
export function sceneModelOf(craft: string): SceneModel | undefined {
  return SCENE_MODELS.get(craft.toUpperCase());
}

/** The view going to a craft's model where it flies (#796); null for a craft without one. */
export function onCraft(state: ViewState, craft: string): ViewState | null {
  const model = sceneModelOf(craft);
  return model === undefined
    ? null
    : {
        ...state,
        on: { kind: 'craft', id: craft.toLowerCase() },
        focus: model.about,
        view: 'free',
        list: null,
      };
}
