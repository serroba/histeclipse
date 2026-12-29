import { biodiversity } from './biodiversity';
import { impactGuide } from './impactGuide';
import { fishPlan } from './fishPlan';
import { cropPlan } from './cropPlan';
import { diseaseSeasons } from './diseaseSeasons';
import { coralOcean } from './coralOcean';
import { borealFire } from './borealFire';
import { boreal } from './boreal';
import { amazon } from './amazon';
import { permafrost } from './permafrost';
import { oceanPlan } from './ocean';
import type { Replace } from './otherPaths';
import { inlandPlan } from './inlandPlan';
import { gaugePlan } from './gauges';
import { riverEvidence } from './riverEvidence';
import { stormPlan } from './stormPlan';
import { firePanel } from './fireOutlook';
import { rainfallPanel } from './rainfall';
import { droughtPanel } from './deficits';
import { heatExposure } from './exposure';
import { coordinates } from './coordinates';
import { regionalPlan } from './regional';
import { sampleWarming } from '../../data/warmingLevels';
import { comparisonTable } from './compare';
/** The values follow the same discrete maps as the globe, at the bar's year. */
import { element } from '../../ui/dom';
import type { ScenarioId, WarmingVariable } from '../../data/warmingTypes';
import { mapReading, type PlaceView } from './readings';
import { atlanticOutlook } from './atlanticOutlook';
import { heatOutlook } from './heatOutlook';
import { seaHorizon } from './seaHorizon';
import { seaOutlook } from './seaOutlook';
import { fromItsName, type PlanPart } from './planGroup';
import type { PlaceTopic, TopicId } from './topics';
import './placePlan.css';

/** Approximate north–south and east–west spans of the nearest-node sampling area. */
export function gridSize(lat: number): string {
  if (Math.abs(lat) === 90) return '1° grid · half cell at the pole';
  const width = Math.round(111.2 * Math.cos((lat * Math.PI) / 180));
  return '1° grid · ≈111 × ' + String(width) + ' km';
}

function annualMap(view: PlaceView): string {
  const { level, fields, point, variable } = view;
  if (level === null) return 'Local maps start at 1.5°C global warming.';
  const map = fields[variable]?.find((row) => row.level === level);
  if (!map) return view.failed ? 'Annual map unavailable.' : 'Loading annual map…';
  const { lat, lon } = sampleWarming(map, point.latitude, point.longitude);
  const label = variable === 'temperature' ? 'warming' : 'rainfall';
  return (
    'Globe · Annual ' +
    label +
    ' at ' +
    String(level) +
    '°C global warming vs 1850–1900. ' +
    coordinates(lat, lon) +
    ' · ' +
    gridSize(lat)
  );
}

function field(variable: WarmingVariable, select: (variable: WarmingVariable) => void) {
  const reading = element('strong');
  const agreement = element('small');
  const label = variable === 'temperature' ? 'Warming' : 'Rainfall';
  const root = element(
    'button',
    { type: 'button' },
    element('span', {}, label),
    reading,
    agreement,
  );
  root.addEventListener('click', () => {
    select(variable);
  });
  return {
    root,
    update(view: PlaceView) {
      root.setAttribute('aria-pressed', String(view.variable === variable));
      const sample = mapReading(view, variable);
      reading.textContent = sample.value;
      agreement.textContent = sample.note;
    },
  };
}

function placeHeading(clear: () => void) {
  const position = element('strong');
  const hint = element('span', {}, 'Tap globe to pin');
  const unpin = element('button', { type: 'button' }, 'Unpin');
  unpin.addEventListener('click', clear);
  return {
    root: element('div', { class: 'plan-place' }, position, hint, unpin),
    update(view: PlaceView) {
      const { latitude, longitude } = view.point;
      const where = coordinates(Number(latitude.toFixed(1)), Number(longitude.toFixed(1)));
      position.textContent = (view.picked ? 'Pinned · ' : 'Centre · ') + where;
      hint.hidden = view.picked;
      unpin.hidden = !view.picked;
    },
  };
}

/** The view at the place on the path picked, and on the one beside it, if any. */
type Pair = readonly [view: PlaceView, other: PlaceView | null];

/** A part told of the other path only by its name. */
interface Alone {
  readonly root: HTMLElement;
  update(view: PlaceView, other: ScenarioId | null): void;
}

/** The place's readings, and its subjects by topic (#2404). */
interface LocationOutlook {
  /** Where the place is, and what the maps read there. */
  readonly root: HTMLElement;
  /** Its subjects, each a row to open, under the topic that asks about them. */
  readonly rows: Readonly<Record<PlaceTopic, readonly HTMLElement[]>>;
  /** `topic` is the one shown: only its subjects are brought up to date. */
  update(view: PlaceView, other: PlaceView | null, topic: TopicId): void;
}

function forestPanels(fire: HTMLDetailsElement) {
  const ground = permafrost();
  const forest = boreal();
  forest.append(borealFire(fire, ground));
  return { forest, ground };
}

/**
 * The place's subjects by topic, each shut until it is opened. Fire weather and frozen ground
 * stand with the forests, whose row leads to both of them and back.
 */
function subjects(
  jump: (year: number) => void,
  compareFoodPaths: () => void,
  replace: Replace,
): Readonly<Record<PlaceTopic, readonly PlanPart<Pair>[]>> {
  const fire = firePanel(jump);
  const { forest, ground } = forestPanels(fire.root);
  const alone = (part: Alone): PlanPart<Pair> => ({
    root: part.root,
    update: (view, other) => {
      part.update(view, other?.scenario ?? null);
    },
  });
  // Keep the compact names for scanning. From the preceding subject, offer the question.
  const ask = (part: PlanPart<Pair>, question: string) => {
    part.root.dataset['question'] = question;
    return part;
  };
  return {
    heat: [
      alone(heatExposure(jump)),
      ask(alone(diseaseSeasons(jump)), 'How might malaria and dengue seasons change?'),
      ask(alone(impactGuide()), 'What do the impact estimates assume?'),
    ],
    water: [
      alone(regionalPlan(jump)),
      ask(alone(rainfallPanel(jump)), 'How could heavy rain and dry spells change?'),
      ask(alone(droughtPanel(jump)), 'How much rain could the region lose?'),
      ask(alone(inlandPlan(jump, replace)), 'How much water could rivers carry?'),
      ask(alone(riverEvidence(jump)), 'Where could rivers flood more often?'),
      ask(stormPlan(jump), 'How might winds and storms change?'),
    ],
    food: [
      alone(cropPlan(jump, compareFoodPaths, replace)),
      ask(alone(fishPlan(jump, compareFoodPaths, replace)), 'How might fish catches change?'),
    ],
    sea: [
      alone(oceanPlan(jump)),
      ask(seaHorizon(), 'How far could seas rise by 2150?'),
      ask(alone(gaugePlan(jump)), 'What could the nearest tide gauge record?'),
    ],
    life: [
      alone(amazon(jump)),
      ask({ root: forest }, 'Where could boreal forests shift?'),
      ask(alone(fire), 'How long could the fire season last?'),
      ask({ root: ground }, 'How much permafrost could thaw?'),
      ask(alone(coralOcean(jump)), 'What happens to tropical coral reefs?'),
      ask(biodiversity(), 'How could habitats change?'),
    ],
  };
}

/**
 * A topic's rows, as they stand on its page. Opened by its name, a row starts at the top of the
 * panel, as a group does (#2388).
 */
const rootsOf = (parts: readonly PlanPart<Pair>[]): readonly HTMLElement[] =>
  parts.map(({ root }) => {
    const name = root.querySelector<HTMLElement>(':scope > summary');
    if (root instanceof HTMLDetailsElement && name) fromItsName(root, name);
    return root;
  });

export function placePlan(
  select: (variable: WarmingVariable) => void,
  clear: () => void,
  jump: (year: number) => void,
  swap: () => void,
  compareFoodPaths: () => void,
  replace: Replace,
  /** The story a place by the Thames offers at its top (#2394). */
  offer: HTMLElement,
): LocationOutlook {
  const amoc = atlanticOutlook();
  const heat = heatOutlook();
  const sea = seaOutlook(jump);
  const heading = placeHeading(clear);
  const temp = field('temperature', select);
  const rain = field('precipitation', select);
  const note = element('p', { class: 'annual-map climate-fine' });
  const compare = comparisonTable(select, jump, swap);
  const single = element(
    'div',
    {},
    element('div', { class: 'climate-row plan-fields' }, temp.root, rain.root),
    heat.root,
    sea.root,
    amoc.root,
  );
  const parts = subjects(jump, compareFoodPaths, replace);
  const root = element(
    'section',
    { class: 'place-plan', 'aria-label': 'Location outlook' },
    heading.root,
    offer,
    note,
    single,
    compare.root,
  );
  return {
    root,
    rows: {
      heat: rootsOf(parts.heat),
      water: rootsOf(parts.water),
      food: rootsOf(parts.food),
      sea: rootsOf(parts.sea),
      life: rootsOf(parts.life),
    },
    update(view, other, topic) {
      heading.update(view);
      note.textContent = annualMap(view);
      if (topic !== 'here' && topic !== 'stories')
        for (const part of parts[topic]) part.update?.(view, other);
      single.hidden = other !== null;
      compare.root.hidden = !other;
      if (other) {
        compare.update(view, other);
        return;
      }
      temp.update(view);
      rain.update(view);
      amoc.update(view);
      heat.update(view);
      sea.update(view);
    },
  };
}
