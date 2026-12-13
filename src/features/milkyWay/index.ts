/**
 * The Milky Way (layer `milkyWay`) on the feature contract (#380): our Galaxy face on beside the
 * globe, the Sun's place in it, and an arm picked by a tap; in deep time, where the Sun was on its
 * orbit round the centre then. And, whether the layer is on or not, the Galaxy in 3D out in the
 * globe's own space (`galaxyLayer.ts`), reached by zooming out past the Solar System, turning
 * with deep time. A tap on one of its names opens its card (`galaxyCards.ts`), with views to go
 * on to. And the stars round the Sun (`starsLayer.ts`), on the way out. Nothing loads but those
 * stars, when the camera heads out, and the pictures of the black hole, when its card opens: the
 * Galaxy is a handful of published numbers (`astro/milkyWay.ts`, `astro/galaxyModel.ts`). Outside this
 * folder, import from here only (#487).
 */

import type { Matrix3 } from '../../astro/matrix';
import { earthFixedToJ2000, sunPositionJ2000 } from '../../astro/precession';
import { evidencePictures, loadGalacticCentrePictures } from '../../data/galacticCentrePictures';
import { loadNearbyStars, starPoints } from '../../data/nearbyStars';
import type { CraftPictureSet } from '../../data/telescopePictures';
import type { JulianDay } from '../../time/julianDay';
import { formatMa } from '../../time/format';
import {
  momentJulianDay,
  withLayer,
  type GlobeCamera,
  type ViewState,
} from '../../state/viewState';
import { starColor } from '../../sky/starColor';
import { feature } from '../feature';
import { galaxyCard, type GalaxyGoes } from './galaxyCards';
import { galaxyLayer } from './galaxyLayer';
import { galaxyPanel } from './galaxyPanel';
import { faceOn, towardsCentre } from './galaxyViews';
import { starsLayer } from './starsLayer';

/** The rail's Kuiper belt stop, in Earth radii: the planets' orbits in view. */
const SOLAR_SYSTEM = 3_750_000;

export const milkyWayFeature = feature({
  id: 'milkyWay',
  needs: ['cards'],
  picks: 'galaxy',
  watches: (state) => [state.layers, state.mode, state.ma],
  mount(context) {
    let picked: string | null = null;
    let last: ViewState | null = null;
    // Earth as it is turned at the moment shown, which a view of the Galaxy is seen past.
    let turned: Matrix3 | null = null;
    const viewOf = (state: ViewState) => {
      const on = state.layers.has('milkyWay') && state.mode === 'globe';
      if (!on) return null;
      const { ma } = state;
      return { picked, past: ma === null || ma === 0 ? null : { ma, when: formatMa(ma) } };
    };
    const panel = context.globe.addLayer(
      galaxyPanel((arm) => {
        picked = arm;
        if (last !== null) panel.update(viewOf(last));
      }),
    );
    const galaxy = context.globe.addLayer(galaxyLayer);
    // The stars round the Sun, fetched once the camera heads out to them.
    const stars = context.globe.addLayer(
      starsLayer(() =>
        loadNearbyStars(`${context.base}data/nearby-stars.json`, context.fetchJson).then(
          (all) => starPoints(all, starColor),
          () => null,
        ),
      ),
    );
    const fly = (camera: (turned: Matrix3) => GlobeCamera) => () => {
      if (turned === null) return;
      const to = camera(turned);
      context.change((state) => ({ ...state, mode: 'globe', focus: 'earth', camera: to }));
    };
    const go: GalaxyGoes = {
      towardsCentre: fly(towardsCentre),
      faceOn: fly(faceOn),
      solarSystem: () => {
        context.change((state) => ({
          ...state,
          camera: { ...state.camera, distance: SOLAR_SYSTEM },
        }));
      },
      pickArm: (id) => {
        picked = id;
        context.change((state) => ({
          ...state,
          layers: withLayer(state.layers, 'milkyWay', true),
        }));
        if (last !== null) panel.update(viewOf(last));
      },
    };
    let pictures: Promise<CraftPictureSet | undefined> | null = null;
    const evidence = () =>
      (pictures ??= loadGalacticCentrePictures(
        `${context.base}data/galactic-centre-pictures.json`,
        context.fetchJson,
      ).then(
        (all) => evidencePictures(all, context.base),
        () => undefined,
      ));
    return {
      show(state, jdTT) {
        last = state;
        turned = earthFixedToJ2000(momentJulianDay(state.time), jdTT as JulianDay);
        // The panel itself draws again only when what it shows changes.
        panel.update(viewOf(state));
        // The Galaxy in space: on the globe, at the moment shown, deep time's or today's.
        const sunKm = sunPositionJ2000(jdTT as JulianDay);
        const globe = state.mode === 'globe';
        galaxy.update(globe ? { ma: state.ma ?? 0, sunKm } : null);
        // The stars as they are now: not in deep time.
        stars.update(globe && (state.ma ?? 0) === 0 ? { sunKm } : null);
      },
      pick(id) {
        // The black hole's card waits for its pictures; without them, it shows all the same.
        const shown = id === 'centre' ? evidence() : Promise.resolve(undefined);
        void shown.then((set) => {
          const card = galaxyCard(id, set, go);
          if (card !== null) context.cards.show(card);
        });
      },
    };
  },
});
