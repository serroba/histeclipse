import { gcatJd } from '../../data/spacecraft';
import { missionNamed } from '../../data/spacecraftMission';
import { momentAt } from '../../eclipses/describe';
import { julianDayNumber } from '../../time/julianDay';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { elementAt } from '../../util/arrays';
import type { FeatureContext } from '../feature';
import { independentRecord } from './apolloEvidence';
import { openApolloPhoto } from './apolloViewer';
import type { CraftTeller, Flying } from './craftTeller';
import { moonInvestigations } from './moonInvestigations';
import type { SpacecraftNeeds } from './views';

const stops = [
  {
    id: 'D00274',
    flight: '11',
    activity: 'eagle',
    text: 'Find Eagle on the [orbital map](lrocApollo11) before revealing the labels. What did a British telescope detect during descent?',
  },
  {
    id: 'D00293',
    flight: '12',
    activity: 'story',
    text: 'Find Surveyor 3 in [Bean’s photograph](apolloSurveyorPhoto). Follow its camera back to Earth, then find both landers [from orbit](lrocApollo12).',
  },
  {
    id: 'D00348',
    flight: '14',
    activity: 'range',
    text: 'Can you measure the distance to [Fra Mauro](lrocApollo14) with light? Send a simulated pulse to the [reflector](ilrsReflectors), then try a robotic rover.',
  },
  {
    id: 'D00385',
    flight: '15',
    activity: 'falcon',
    text: 'Look past [Falcon](lrocApollo15) to the hills. Can you match the crew’s skyline with a view reconstructed from [Japan’s Kaguya orbiter](kaguyaApollo15)?',
  },
  {
    id: 'D00442',
    flight: '16',
    activity: 'telescope',
    text: 'Can a telescope on Earth resolve [Orion’s descent stage](lrocApollo16)? Try a wider mirror, then move closer.',
  },
  {
    id: 'D00464',
    flight: '17',
    activity: 'soil',
    text: 'Follow [sample 74220](nasa74220) from [Taurus–Littrow](lrocApollo17) to the lab. Could a lunar rock reach Earth without a crew?',
  },
] as const;
type Context = FeatureContext<SpacecraftNeeds>;
type Show = (card: MarkerCardContent) => void;

function step(label: string, run: () => void): RelatedStep {
  return { label, run, explain: '' };
}

function visit(context: Context, record: Flying['record'], index: number) {
  const { id } = elementAt(stops, index);
  const site = record.craft.find((c) => c.id === id)?.landing;
  const mission = missionNamed(record.missions, id);
  if (!mission || !site || site.date === null || site.lat === null || site.lon === null) {
    context.notify('This landing record is unavailable.');
    return;
  }
  const time = momentAt(julianDayNumber(gcatJd(site.date)));
  const camera = { target: { latitude: site.lat, longitude: site.lon }, distance: 1.8 };
  // Previous and Next move within one visit. Browser Back leaves the whole journey.
  context.change((state) => ({ ...state, camera, time, mission: mission.id }));
  context.camera.setCamera(camera);
}

function conclusion(show: Show, previous: RelatedStep, restart: RelatedStep, finish: RelatedStep) {
  show({
    title: 'How the evidence fits together',
    facts: [
      [
        'What',
        'Robots can leave reflectors and return rocks. What ties people to the sites? Compare the [paths between landers](lrocApollo12), [Bean’s photo](apolloSurveyorPhoto) and [the camera](jplSurveyorCamera) the crew brought home.',
      ],
    ],
    links: [],
    related: [previous, restart, finish],
  });
}

function photographs(context: Context, flight: string, show: Show, back: RelatedStep): RelatedStep {
  const orbit = step('Orbital photo', () => {
    openApolloPhoto('apollo-' + flight, context.fetchJson);
  });
  if (flight !== '12') return orbit;
  return step('Compare photos', () => {
    const surface = step('Surface photo', () => {
      openApolloPhoto('surveyor', context.fetchJson);
    });
    show({
      title: 'Two views of the same crater',
      facts: [
        [
          'What',
          'Find Intrepid behind Surveyor 3 in [Bean’s photo](apolloSurveyorPhoto). In the [orbital view](lrocApollo12), turn on the labels and trace the route between them.',
        ],
      ],
      links: [],
      related: [back, surface, orbit],
    });
  });
}

function atSite(
  context: Context,
  moon: ReturnType<typeof moonInvestigations>,
  record: Flying['record'],
  index: number,
  show: Show,
  finish: RelatedStep,
) {
  const stop = elementAt(stops, index);
  const craft = record.craft.find((each) => each.id === stop.id);
  if (!craft) return;
  const name = craft.name;
  const previous = stops[index - 1];
  const next = stops[index + 1];
  const go = (label: string, i: number) =>
    step(label, () => {
      visit(context, record, i);
    });
  const back = { ...step('Back to stop ' + String(index + 1), present), back: true } as const;
  const actions = moon.activities(stop.id, record.craft, show, back);
  const site = stop.activity;
  const explore =
    site === 'eagle' || site === 'falcon'
      ? step(site === 'eagle' ? 'Who tracked Eagle?' : 'Compare skylines', () => {
          show(independentRecord(site, back));
        })
      : actions[site];
  const photo = photographs(context, stop.flight, show, back);
  const onward = next
    ? go('Next · Apollo ' + next.flight, index + 1)
    : step('How it fits', () => {
        conclusion(show, back, go('Start again', 0), finish);
      });
  function present() {
    show({
      title: String(index + 1) + ' of 6 · Apollo ' + stop.flight + ' · ' + name,
      facts: [['What', stop.text]],
      links: [],
      primaryWays: 3,
      related: [
        {
          ...(previous ? go('Previous · Apollo ' + previous.flight, index - 1) : finish),
          back: true,
        },
        photo,
        explore,
        onward,
      ],
    });
  }
  present();
  return () => {
    const [evidence] = moon.ways(craft, record.craft, show, present);
    evidence?.run();
  };
}

/** The tour owns the same corner and clock as a picked craft. Keep a chapter intact
 * across redraws, including the dates before Apollo 12 when all missions are visible. */
export function withMoonTour(context: Context, ordinary: CraftTeller): CraftTeller {
  const moon = moonInvestigations(context);
  let current: { mission: string | null; inspect: () => void } | undefined;
  function exit() {
    moon.leave(true);
    current = undefined;
    context.cards.tell('spacecraft', null);
    context.change((state) =>
      state.explore === 'moon-evidence' ? { ...state, explore: 'moon-landings' } : state,
    );
  }
  function show(card: MarkerCardContent) {
    context.cards.tell('spacecraft', { key: 'moon-evidence', card, away: exit });
  }
  function start(now: Flying, index: number) {
    const returning =
      (history.state as { moonTourReturn?: boolean } | null)?.moonTourReturn === true;
    const finish = step(
      returning ? 'Back to starting view' : 'Leave tour',
      returning
        ? () => {
            history.back();
          }
        : exit,
    );
    const inspect = atSite(context, moon, now.record, index, show, finish);
    if (inspect) current = { mission: now.followed, inspect };
  }
  return {
    show(state, now) {
      if (
        now &&
        state.explore === 'moon-evidence' &&
        state.focus === 'moon' &&
        state.layers.has('spacecraft') &&
        state.selection === null &&
        state.on === null
      ) {
        const reading = moon.update(state, now.jdTT);
        if (current && (current.mission === now.followed || (reading && state.mission === null)))
          return;
        const index = stops.findIndex(
          (stop) => missionNamed(now.record.missions, stop.id)?.id === now.followed,
        );
        if (index >= 0) {
          if (!current) ordinary.show(state, null);
          moon.leave();
          start(now, index);
          return;
        }
      }
      if (current) {
        current = undefined;
        moon.leave();
        context.cards.tell('spacecraft', null);
      }
      ordinary.show(state, now);
    },
    pick(id) {
      if (!current) ordinary.pick(id);
      else {
        moon.leave(true);
        current.inspect();
      }
    },
  };
}
