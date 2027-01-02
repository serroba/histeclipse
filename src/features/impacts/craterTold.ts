/**
 * A crater told of in the corner of the view, once the view has flown to it: its facts and photo,
 * a play of its impact, how it was dated (#1485), and the way to the Earth when it struck (#731).
 */

import { placeThen, type Impact, type Impacts } from '../../data/impacts';
import { loadPictures, pictureFor, type Pictures } from '../../data/pictures';
import { whenItStruck } from '../../explore/related';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { withDating } from '../../ui/datingSteps';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { markerTeller, type MarkerTeller } from '../../ui/told/markers';
import { showOnly } from '../datedOnly';
import { craterDating } from './dating';
import type { ImpactsContext } from './needs';
import { impactCard, pickedImpact, placeMaFor, type ImpactPlay } from './view';

/** How near a tap goes to the smallest, Earth radii from its centre. */
const NEAREST = 1.05;
/** And to one in deep time, whose maps are coarser. */
const NEAREST_THEN = 1.25;
/** A crater this many km across is seen whole, with as much again around it, from 1 radius up. */
const WHOLE_KM = 2000;
/** From here the side of the Earth one struck is in view. */
const WHEN_IT_STRUCK = 2.6;

interface Craters {
  /** The craters, once loaded. */
  readonly data: () => Impacts | null;
  /** The view last shown: what a crater is told of against. */
  readonly latest: () => ViewState | null;
  readonly play: (spec: ImpactPlay) => void;
}

/** The map the craters are drawn on in the view shown: today's, or one of deep time. */
function mapMa(state: ViewState | null): number {
  return placeMaFor(state?.deepScale ?? 'all', state?.ma ?? 0);
}

/** How near a tap takes the camera: the larger, the further. */
function nearTo(impact: Impact | undefined, state: ViewState | null): number {
  const whole = 1 + (impact?.diameterKm ?? 0) / WHOLE_KM;
  return Math.max(mapMa(state) > 0 ? NEAREST_THEN : NEAREST, whole);
}

export function craterTeller(context: ImpactsContext, craters: Craters): MarkerTeller {
  const only = showOnly(context);
  const photos = loadOnce<Pictures>({
    fetch: () => loadPictures(`${context.base}data/impact-pictures.json`, context.fetchJson),
    what: 'the craters’ photos',
    retryInNotice: true,
    context: {
      ...context,
      refresh: () => {
        teller.again();
      },
    },
  });
  const crater = (id: string) => pickedImpact(craters.data(), `impact:${id}`);

  /** The Earth when it struck, facing where the plates had it, and from far enough to see it. */
  function struckFrom(data: Impacts, impact: Impact): RelatedStep[] {
    const step = whenItStruck(impact.olderMa, impact.youngerMa, craters.latest()?.ma ?? null);
    const where = step === null ? null : placeThen(data, impact, step.ma);
    if (step === null || where === null) return [];
    return [
      {
        label: step.label,
        explain: step.explain,
        run: () => {
          teller.leave();
          context.deepTime.goTo(step.ma, 'impacts', where);
          context.strikes.zoomTo(WHEN_IT_STRUCK);
        },
      },
    ];
  }

  function cardOf(data: Impacts, impact: Impact): MarkerCardContent {
    // It stays told of while the reader scrubs: played on the map its marker is on by then.
    const locate = () => {
      const place = placeThen(data, impact, mapMa(craters.latest()));
      if (place === null)
        context.notify(`No reconstructed position for ${impact.name} at this time.`);
      return place;
    };
    const card = impactCard(impact, locate, (spec) => {
      // What it offered takes the view over.
      teller.leave();
      craters.play(spec);
    });
    const photo = pictureFor(
      photos.value(),
      String(impact.id),
      `The ${impact.name} impact structure`,
    );
    return withDating(
      {
        ...card,
        ...(photo.image === undefined ? {} : { image: photo.image }),
        links: [...card.links, ...photo.links],
        related: struckFrom(data, impact),
      },
      {
        ...craterDating(impact.name),
        // Back from a method's, with its photo if it came meanwhile.
        again: () => cardOf(data, impact),
        only: (method) => {
          only(method);
          teller.rise();
        },
      },
      teller.show,
    );
  }

  const teller = markerTeller('impact', context, {
    card(id) {
      const data = craters.data();
      const impact = crater(id);
      if (data === null || impact === undefined) return null;
      photos.want();
      return cardOf(data, impact);
    },
    near: (id) => nearTo(crater(id), craters.latest()),
    // What it is, and its age.
    inSight: 2,
  });
  return teller;
}
