/**
 * Going to a craft, and telling of it beside the view. One with a model is flown to, and told of
 * for as long as the camera is on it. Any other on its way round the Sun is seen from just beyond
 * it, and told of until it is put away or the view goes elsewhere.
 */

import { sunPositionJ2000 } from '../../astro/precession';
import { writtenDate } from '../../data/craftCard';
import type { Craft } from '../../data/spacecraft';
import { missionNamed, missionView, type Mission } from '../../data/spacecraftMission';
import type { Telescope } from '../../data/telescopes';
import { fromACraft } from '../../explore/related';
import type { Body, GlobeCamera, ViewState } from '../../state/viewState';
import type { JulianDay } from '../../time/julianDay';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import type { FeatureContext } from '../feature';
import { allTelescopes } from '../../ui/told/allTelescopes';
import { beyond } from '../../ui/told/beyond';
import type { SceneCraft } from './craftLayer';
import { onCraft } from './craftModels';
import { moonInvestigations } from './moonInvestigations';
import { craftPictures } from './craftPictures';
import { craftStory } from './craftStory';
import { discoveries } from './gaia';
import type { SpacecraftNeeds } from './views';

const GAIA = 'd00937';
/** Nearer than this to Earth, km, it is seen from where the camera is. */
const ABOUT_EARTH_KM = 5e6;
/** The nearest the camera stays to the Sun, km: half the way from Earth. */
const CLEAR_OF_THE_SUN_KM = 7.5e7;

/** The record the craft are told from. */
interface Record {
  readonly craft: readonly Craft[];
  readonly missions: readonly Mission[];
  readonly wheres: { approximate(craft: Craft): boolean };
}

/** What a moment shows, as the layer last drew it. */
export interface Flying {
  readonly record: Record;
  readonly craft: readonly Pick<SceneCraft, 'id' | 'km' | 'at' | 'ring'>[];
  readonly jdTT: number;
  /** The mission followed, and the craft the camera is on. */
  readonly followed: string | null;
  readonly on: string | null;
}

export interface CraftTeller {
  readonly pick: (id: string) => void;
  /** What is shown now; null with the layer off. */
  readonly show: (state: ViewState, flying: Flying | null) => void;
}

/** Its mission's journey (#731), unless that is the one followed. */
function follow(
  context: Pick<FeatureContext<'anchors'>, 'anchors'>,
  own: Mission | null,
  followed: string | null,
): RelatedStep[] {
  if (own?.craft[0] === undefined) return [];
  const start = writtenDate(own.craft[0].launch);
  return fromACraft(own.title, own.id === followed, start).map((step) => ({
    ...step,
    run: () => {
      context.anchors.open({ body: own.aboutEarth ? 'earth' : 'sun', view: missionView(own) });
    },
  }));
}

/** Where its story leads: Gaia to its finds, any to its mission, a telescope to the others. */
function ways(
  context: FeatureContext<SpacecraftNeeds>,
  { record, followed }: Flying,
  craft: Craft,
  more: {
    readonly telescope: boolean;
    readonly moon: ReturnType<typeof moonInvestigations>;
    /** Open an observation in the craft’s place, then return to its record. */
    readonly show: (finds: MarkerCardContent) => void;
    readonly back: () => void;
  },
): RelatedStep[] {
  const visit = (hip: number): void => {
    context.change((state) => ({ ...state, exo: String(hip) }));
  };
  return [
    ...(craft.id.toLowerCase() === GAIA ? [discoveries(context, more.show, more.back, visit)] : []),
    ...more.moon.ways(craft, record.craft, more.show, more.back),
    ...follow(context, missionNamed(record.missions, craft.id), followed),
    ...(more.telescope ? [allTelescopes(context)] : []),
  ];
}

/** The camera just beyond a craft on its way round the Sun; null for one about Earth or a world. */
function outTo({ craft, jdTT }: Flying, id: string) {
  const place = craft.find((each) => each.id === id);
  if (place?.at !== null || place.ring === true) return null;
  if (Math.hypot(...place.km) < ABOUT_EARTH_KM) return null;
  const sun = sunPositionJ2000(jdTT as JulianDay);
  const [x, y, z] = place.km;
  return beyond([x - sun[0], y - sun[1], z - sun[2]], CLEAR_OF_THE_SUN_KM);
}

/** One tapped that the camera is not on, and the body in view since. */
interface Picked {
  readonly id: string;
  readonly focus: Body;
  /** On its way then: its story goes with it, once its flight is over. */
  readonly flying: boolean;
}

/** Going to craft `id`: the view, and what is then told of until it is left. */
function toward(
  state: ViewState,
  id: string,
  { craft }: Flying,
  camera: GlobeCamera | null,
): readonly [ViewState, Picked | null] {
  const there = onCraft(state, id);
  if (there !== null) return [there, null];
  const flying = craft.some((each) => each.id === id);
  return camera === null
    ? [state, { id, focus: state.focus, flying }]
    : [
        { ...state, on: null, focus: 'sun', view: 'free', camera },
        { id, focus: 'sun', flying },
      ];
}

function flightEnded(picked: Picked | null, now: Flying | null): boolean {
  if (picked === null || now === null || !picked.flying) return false;
  return !now.craft.some(({ id }) => id === picked.id);
}

function leftSite(picked: Picked | null, state: ViewState): boolean {
  return !picked || !state.layers.has('spacecraft') || state.selection !== null;
}

export function craftTeller(
  context: FeatureContext<SpacecraftNeeds>,
  telescope: (craft: string) => Telescope | undefined,
): CraftTeller {
  const pictures = craftPictures(context);
  const moon = moonInvestigations(context);
  let flying: Flying | null = null;
  let picked: Picked | null = null;
  let told = '';

  function tell(key: string, card: MarkerCardContent, stays: boolean): void {
    context.cards.tell('spacecraft', {
      key,
      card,
      stays,
      away: () => {
        moon.leave(true);
        picked = null;
        told = '';
      },
    });
  }

  function say(id: string | null): void {
    const craft = flying?.record.craft.find((each) => each.id.toLowerCase() === id?.toLowerCase());
    if (flying === null || craft === undefined) {
      if (told !== '') context.cards.tell('spacecraft', null);
      told = '';
      return;
    }
    const { record, followed, on } = flying;
    pictures.ask(context.refresh.bind(context));
    const [own, shots] = [telescope(craft.id), pictures.of(craft.id)];
    // The moments of one craft, with nothing more known of it, cost nothing.
    const next = [craft.id, own !== undefined, shots !== undefined, followed].join(' ');
    if (next === told) return;
    told = next;
    const card = craftStory(craft, {
      approximate: record.wheres.approximate(craft),
      telescope: own,
      pictures: shots,
      related: ways(context, flying, craft, {
        moon,
        telescope: own !== undefined,
        show(detail) {
          if (craft.id.toLowerCase() === GAIA) tell('gaia finds', detail, true);
          else tell(`craft ${craft.id}`, detail, on !== null);
        },
        back() {
          told = '';
          say(craft.id);
        },
      }),
    });
    tell(`craft ${craft.id}`, card, on !== null);
  }

  return {
    pick(id) {
      if (flying === null) return;
      const from = flying;
      if (!from.record.craft.some((each) => each.id === id)) return;
      moon.leave();
      told = '';
      const camera = outTo(from, id);
      context.change((state) => {
        const [view, next] = toward(state, id, from, camera);
        picked = next;
        return view;
      });
      // One with a model is told of once the camera is on it.
      if (picked === null) return;
      if (camera !== null) context.camera.setCamera(camera);
      say(id);
    },
    show(state, now) {
      flying = now;
      if (now?.on !== null || picked?.focus !== state.focus) picked = null;
      if (leftSite(picked, state)) moon.leave();
      // The Surveyor story deliberately visits dates before Intrepid flew.
      if (now && moon.update(state, now.jdTT)) return;
      if (flightEnded(picked, now)) picked = null;
      say(now?.on ?? picked?.id ?? null);
    },
  };
}
