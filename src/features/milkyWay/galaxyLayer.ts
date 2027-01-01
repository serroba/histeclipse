/**
 * The Milky Way in 3D, in the globe's own scene (#434): the model's points (`astro/galaxyModel`)
 * placed each moment where the Galaxy is about the Sun (`galaxyPlacement`), so zooming out from
 * Earth past the Solar System and the nearby stars reaches it, the same space throughout. It
 * shows as the camera leaves the Solar System (`galaxyShown`), and names the Sun, the centre and
 * the arms when it is near whole in view.
 *
 * Its stars are drawn as light from outside, and as points where a browser cannot
 * (`galaxyStars.ts`).
 */

import { Group } from 'three';
import { MAGNETAR } from './flareGalaxy';
import { patternsShown } from '../../astro/galaxyModel';
import { ARMS } from '../../astro/milkyWay';
import { needing } from '../../globe/layerCapabilities';
import { galacticGuide } from './armView';
import type { GlobeLayer, LayerHost } from '../../globe/layerHost';
import type { WindId } from '../../data/galaxyWinds';
import { nebulaMarkers } from './nebulaMarkers';
import { galaxyStars } from './galaxyStars';
import { ruledLabels, type RuledName } from './nameBoard';
import { namedUnder, starlight, topicAt, type TopicShown } from './topicLight';
import { galaxyNames, galaxyShown, placementMatrix, sunInModel } from './galaxyPlacement';
import { windMap } from './windMap';

type Triple = readonly [number, number, number];

/** What the Galaxy shows: the moment, Ma (0 today), and the Sun's J2000 km from Earth then. */
export interface GalaxyInput {
  /** Keep the same sky up and Earth in the middle as a wave passes through the disc. */
  readonly followingWave?: boolean;
  readonly ma: number;
  readonly sunKm: Triple;
  /** The camera is at the black hole (`centreLayer.ts`): its glow, blown up there, and the
   * Galaxy's names are left out, the stars kept round about. */
  readonly atCentre?: boolean;
  readonly selected?: string | null;
  readonly nebulae?: boolean;
  /** Another galaxy's wind to draw on this one, for scale. */
  readonly wind?: WindId | null;
  /** How much of the Galaxy had formed on the universe's clock, 0 to 1 (#1950): its drawing
   * fades with it, while the view out here stays the Galaxy's, the planets left behind. */
  readonly formed?: number;
  /** The kind of thing named, on a phone (#2322); null or absent names them all. */
  readonly topic?: TopicShown | null;
  /** Colour says how we know it (#2339): the model, which this is, in grey. */
  readonly known?: boolean;
}

/** How much of the Galaxy had formed: all of it unless the universe's clock says otherwise. */
function formedOf(input: GalaxyInput | null): number {
  return input?.formed ?? 1;
}

/**
 * The three.js layer the Galaxy is also on: out at its scale the camera draws that layer alone,
 * for the Solar System's objects there are far below a pixel and beyond the graphics' precision,
 * which smears them across the view.
 */
const GALAXY_ONLY = 1;

/**
 * Out at the Galaxy's scale: the camera draws the Galaxy alone, and the Solar System's markers,
 * all on one point there, give way to its names (spaceMarkers' rule in milkyWay.css). Coming
 * back in, the camera draws what it did before.
 */
function galacticView(host: LayerHost) {
  let before: number | null = null;
  return (out: boolean): void => {
    if (out) {
      host.container.dataset['galactic'] = 'true';
      before ??= host.camera.layers.mask;
      host.camera.layers.set(GALAXY_ONLY);
      return;
    }
    delete host.container.dataset['galactic'];
    if (before !== null) host.camera.layers.mask = before;
    before = null;
  };
}

/** What is left of the stars under another galaxy's wind: its circle lies over the bulge, so the old
 * ones there give way to it. */
const UNDER_WIND: ReturnType<typeof starlight> = { old: 0.3, arms: 0.8 };

function lightLeft(input: GalaxyInput | null, topic: TopicShown | null) {
  return (input?.wind ?? null) === null ? starlight(topic) : UNDER_WIND;
}

/** What kind of thing one of the Galaxy's own names is, for the rule (`nameRule.ts`). */
function kindOf(key: string): RuledName['kind'] {
  if (key === 'sun' || key === 'centre') return key;
  return ARMS.some((arm) => arm.id === key) ? 'arm' : 'black-hole';
}

/** The names offered while `shown` of the Galaxy is: none until it is all but whole in view. */
function namesInView(
  input: GalaxyInput | null,
  shown: number,
  topic: TopicShown | null,
): RuledName[] | null {
  if (input === null || shown < 0.9 || input.atCentre === true || input.selected === 'flare')
    return null;
  const { ma, selected } = input;
  const flare: RuledName[] =
    topic === 'stars' && ma === 0
      ? [{ key: 'flare', kind: 'magnetar', name: 'SGR 1806−20', at: MAGNETAR, topic: true }]
      : [];
  const open = topic !== null && topic !== 'rest';
  // The one picked keeps its name whatever topic is open (#2332).
  return [
    ...flare,
    ...galaxyNames(ma, patternsShown(ma) > 0.5)
      .filter(({ key }) => namedUnder(topic, key) || key === selected)
      // The gold arc marks a selected arm.
      .filter(({ key }) => key !== selected || kindOf(key) !== 'arm')
      .map((name) => ({
        ...name,
        kind: kindOf(name.key),
        selected: name.key === selected,
        topic: open,
        // Of the arms, the outer first: their names lie apart, clear of the crowd at the centre.
        weight: kindOf(name.key) === 'arm' ? Math.hypot(name.at[0], name.at[1]) : 0,
      })),
  ];
}

function galaxyLabels(host: LayerHost) {
  return ruledLabels(host, {
    className: 'galaxy-labels',
    labelClass: 'galaxy-space-name',
    testId: 'galaxy-labels',
    pickPrefix: 'galaxy',
  });
}

export const galaxyLayer = needing(
  ['holdPoint', 'frameGalaxy'],
  (host): GlobeLayer<GalaxyInput | null> => {
    const group = new Group();
    group.name = 'galaxy';
    group.matrixAutoUpdate = false;
    group.visible = false;
    const stars = galaxyStars(host, group);
    for (const object of [group, ...group.children]) object.layers.enable(GALAXY_ONLY);
    host.scene.add(group);
    const guide = galacticGuide(host, group);
    const wind = windMap(group);
    const labels = galaxyLabels(host);
    const galactic = galacticView(host);
    let input: GalaxyInput | null = null;
    nebulaMarkers(
      host,
      group,
      () => input?.nebulae === true && host.camera.position.length() <= 5e14,
      () => input?.topic ?? null,
    );
    let placedMa: number | null = null;
    let shown = -1;
    let beyond = false;
    let topic: TopicShown | null = null;

    /** How much shows at this camera, the patterns as far as their time allows; the names. */
    function fade(): void {
      const distance = host.camera.position.length();
      const base = input === null ? 0 : galaxyShown(distance);
      const far = base > 0 && distance > 5e14;
      // Keep some of the disc's own points in the sky until the detectors fill the view.
      // Only the usual base controls the Solar System's visibility and names.
      const sky =
        input?.followingWave === true
          ? 0.35 * Math.min(1, Math.max(0, Math.log10(distance / 5) / 2))
          : 0;
      const now =
        Math.max(base, sky, input?.selected === 'flare' ? 0.23 : 0) *
        Math.min(1, Math.max(0, (2e15 - distance) / 1.5e15)) *
        formedOf(input);
      const open = topicAt(input?.topic, distance);
      if (now === shown && far === beyond && open === topic) return;
      beyond = far;
      topic = open;
      shown = now;
      // A deep-time scrub changes the age even at Earth scale. Only position
      // the stars when they enter view, using the latest age on that frame.
      if (now > 0 && input && placedMa !== input.ma) {
        placedMa = input.ma;
        stars.place(input.ma);
      }
      group.visible = now > 0;
      galactic(base >= 0.9);
      stars.show(now, lightLeft(input, open), input);
      labels.show(far ? null : namesInView(input, now, open), group.matrix);
      host.requestRender();
    }

    host.afterRender(() => {
      fade();
      stars.draw();
    });

    return {
      update(next) {
        const toScene = host.spaceToScene();
        if (next === null || toScene === null) {
          guide(null, 0);
          input = null;
          host.frameGalaxy(null);
          group.visible = false;
          shown = -1;
          labels.show(null, group.matrix);
          return;
        }
        input = next;
        stars.known(next.known === true);
        group.matrix.fromArray(placementMatrix(toScene, sunInModel(next.ma), next.sunKm));
        group.matrixWorldNeedsUpdate = true;
        // Recentring on Sagittarius A* and rolling to galactic north would flip
        // the approaching front to the other side of Earth, then flip it back.
        host.frameGalaxy(next.followingWave === true ? null : group.matrix);
        guide(next.selected ?? null, next.ma);
        wind(next.wind ?? null);
        if (shown !== 0) shown = -1;
        fade();
      },
    };
  },
);
