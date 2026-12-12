/**
 * The cold and the suffocating seas on the globe (#1202, #1208): a white ice sheet at its
 * centre, reaching as far as the moment says, textured close up (`iceSheet.ts`, #1582), and patches of oxygen-poor water spreading round
 * another place, as strongly as it says (`seasModel.ts`), over the sea only, by the Earth
 * shader's part (`anoxicSeasPart.ts`). An illustration. A layer on the globe's host:
 * `globe.addLayer(seasLayer)`.
 *
 * Three.js glue, covered by the Playwright suite.
 */

import { Group, Vector3 } from 'three';

import type { GeoPoint } from '../../core/geo';
import { geoToVector } from '../../globe/geo';
import type { LayerFactory } from '../../globe/layerHost';
import type { Patch } from './anoxicExtent';
import { iceSheet } from './iceSheet';
import { ANOXIC_SEAS_PART } from './anoxicSeasPart';
import type { Seas } from './seasModel';

/** The seas at a moment: where the ice is centred, the oxygen-poor water's patches, and how much. */
export interface SeasMoment {
  readonly ice: GeoPoint | null;
  readonly patches: readonly Patch[];
  readonly seas: Seas;
}

export const seasLayer: LayerFactory<SeasMoment | null> = (host) => {
  const group = new Group();
  group.visible = false;
  const ice = iceSheet(import.meta.env.BASE_URL, () => {
    host.requestRender();
  });
  group.add(ice.mesh);
  host.onEarth.add(group);
  const anoxia = host.earthPart(ANOXIC_SEAS_PART);
  let placed = '';
  const centre = new Vector3();

  return {
    update(moment) {
      host.container.dataset['seas'] = moment === null ? 'off' : 'on';
      group.visible = moment !== null;
      if (moment === null) anoxia.anoxiaStrength.value = 0;
      if (moment !== null) {
        const key = JSON.stringify([moment.ice, moment.patches]);
        if (key !== placed) {
          placed = key;
          anoxia.anoxiaPatches.value.forEach((patch, index) => {
            const drawn = moment.patches[index];
            if (drawn === undefined) {
              patch.set(0, 1, 0, 0);
              return;
            }
            const centre = new Vector3(...geoToVector(drawn.place, 1)).normalize();
            patch.set(centre.x, centre.y, centre.z, (drawn.reach * Math.PI) / 180);
          });
        }
        const { seas } = moment;
        if (moment.ice === null) ice.place(centre, 0);
        else ice.place(centre.set(...geoToVector(moment.ice, 1)), seas.ice);
        anoxia.anoxiaStrength.value = seas.anoxia;
      }
      host.requestRender();
    },
    dispose() {
      ice.dispose();
      group.removeFromParent();
    },
  };
};
