/**
 * Producers' lights, a metal's (#2075) or the fuels' (#2077): the countries' glows and the mines'
 * glints on the ground (`groundLights.ts`), and the countries that produced the most named beside
 * theirs, each with its share of the world's; then a metal's mines (#2078), by name alone.
 *
 * Three.js glue; what it draws is worked out in `metals/model.ts` and `dug.ts`.
 */

import { Object3D, Vector3 } from 'three';

import { geoToVector } from '../../globe/geo';
import type { LayerFactory } from '../../globe/layerHost';
import { groundLights, type GroundLights } from './groundLights';
import { earthAnchor, floatingNames, type FloatingName } from './pieces';
import { producerWords, type Producer } from './producers';

export interface ProducerLightsInput extends GroundLights {
  readonly producers: readonly Producer[];
  /** Mines named beside their glints (#2078), where the countries' names leave room. */
  readonly mines?: readonly Named[];
}

type Named = Pick<Producer, 'name' | 'at'>;
const NONE: readonly never[] = [];

const same = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a === b || (a.length === b.length && a.every((each, i) => each === b[i]));

/** A name's place on the ground, and where that is in the scene, read each frame. */
interface Place {
  readonly ground: Object3D;
  readonly at: Vector3;
}

export const producerLights: LayerFactory<ProducerLightsInput | null> = (host) => {
  const ground = groundLights(host);
  const anchor = earthAnchor(host);
  const centre = new Vector3();
  let places: Place[] = [];
  // Before the names are placed, as they are asked for places in the scene.
  host.afterRender(() => {
    for (const place of places) place.ground.getWorldPosition(place.at);
  });
  const names = floatingNames(host, 'is-producers', () => ({
    centre: anchor.centre(centre),
    radius: anchor.radius(),
  }));

  function name(producers: readonly Producer[], mines: readonly Named[]): void {
    for (const place of places) place.ground.removeFromParent();
    places = [...producers, ...mines].map(({ at: [latitude, longitude] }, i) => {
      const place = { ground: new Object3D(), at: new Vector3() };
      // A mine's on the ground itself, or close up it would stand kilometres off.
      const lift = i < producers.length ? 1.01 : 1;
      place.ground.position.set(...geoToVector({ latitude, longitude }, lift));
      host.onEarth.add(place.ground);
      return place;
    });
    const beside = (text: string, kind: string, i: number): FloatingName => ({
      text,
      at: places[i]?.at ?? new Vector3(),
      kind,
      grounded: true,
    });
    // The mines after the countries: a name that would cover one before it is left out.
    names.set([
      ...producers.map((producer, i) => ({
        ...beside(producerWords(producer), 'is-producer', i),
        shifts: 'near' as const,
      })),
      ...mines.map((mine, i) => ({
        ...beside(mine.name, 'is-mine', producers.length + i),
        pinned: true,
      })),
    ]);
  }

  let named: readonly Producer[] = NONE;
  let mined: readonly Named[] = NONE;
  return {
    update(input) {
      ground.update(input);
      const producers = input?.producers ?? NONE;
      const mines = input?.mines ?? NONE;
      if (producers === named && same(mines, mined)) return;
      named = producers;
      mined = mines;
      name(producers, mines);
    },
    dispose() {
      ground.dispose?.();
      name(NONE, NONE);
      names.dispose();
    },
  };
};
