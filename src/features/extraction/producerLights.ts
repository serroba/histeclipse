/**
 * Producers' lights, a metal's (#2075) or the fuels' (#2077): the countries' glows and the mines'
 * glints on the ground (`groundLights.ts`), and the countries that produced the most named beside
 * theirs, each with its share of the world's.
 *
 * Three.js glue; what it draws is worked out in `metals/model.ts` and `dug.ts`.
 */

import { Object3D, Vector3 } from 'three';

import { geoToVector } from '../../globe/geo';
import type { LayerFactory } from '../../globe/layerHost';
import { groundLights, type GroundLights } from './groundLights';
import { earthAnchor, floatingNames } from './pieces';
import { producerWords, type Producer } from './producers';

export interface ProducerLightsInput extends GroundLights {
  readonly producers: readonly Producer[];
}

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

  function name(producers: readonly Producer[]): void {
    for (const place of places) place.ground.removeFromParent();
    places = producers.map(({ at: [latitude, longitude] }) => {
      const place = { ground: new Object3D(), at: new Vector3() };
      place.ground.position.set(...geoToVector({ latitude, longitude }, 1.01));
      host.onEarth.add(place.ground);
      return place;
    });
    names.set(
      producers.map((producer, i) => ({
        text: producerWords(producer),
        at: places[i]?.at ?? new Vector3(),
        kind: 'is-producer',
        shifts: 'near',
        grounded: true,
      })),
    );
  }

  let named: readonly Producer[] = [];
  return {
    update(input) {
      ground.update(input);
      const producers = input?.producers ?? [];
      if (producers === named) return;
      named = producers;
      name(producers);
    },
    dispose() {
      ground.dispose?.();
      name([]);
      names.dispose();
    },
  };
};
