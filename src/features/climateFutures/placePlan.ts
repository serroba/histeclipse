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
import { planGroup, type PlanPart } from './planGroup';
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

interface LocationOutlook {
  root: HTMLElement;
  update(view: PlaceView, other: PlaceView | null): void;
}

function forestPanels(fire: HTMLDetailsElement) {
  const ground = permafrost();
  const forest = boreal();
  forest.append(borealFire(fire, ground));
  return { forest, ground };
}

/** The evidence by subject, each group shut until it is opened. */
function evidence(jump: (year: number) => void, compareFoodPaths: () => void, replace: Replace) {
  const fire = firePanel(jump);
  const { forest, ground } = forestPanels(fire.root);
  const alone = (part: Alone): PlanPart<Pair> => ({
    root: part.root,
    update: (view, other) => {
      part.update(view, other?.scenario ?? null);
    },
  });
  return [
    planGroup<Pair>('Heat and health', [
      alone(heatExposure(jump)),
      alone(diseaseSeasons(jump)),
      alone(impactGuide()),
    ]),
    planGroup<Pair>('Seasons, rain and fire', [
      alone(regionalPlan(jump)),
      alone(rainfallPanel(jump)),
      alone(droughtPanel(jump)),
      alone(fire),
    ]),
    planGroup<Pair>('Rivers, water and storms', [
      alone(inlandPlan(jump, replace)),
      alone(riverEvidence(jump)),
      alone(gaugePlan(jump)),
      stormPlan(jump),
    ]),
    planGroup<Pair>('Food', [
      alone(cropPlan(jump, compareFoodPaths, replace)),
      alone(fishPlan(jump, compareFoodPaths, replace)),
    ]),
    planGroup<Pair>('Oceans, ice and later sea levels', [
      alone(oceanPlan(jump)),
      alone(coralOcean(jump)),
      seaHorizon(),
    ]),
    planGroup<Pair>('Forests, frozen ground and wildlife', [
      alone(amazon(jump)),
      { root: forest },
      { root: ground },
      biodiversity(),
    ]),
  ];
}

export function placePlan(
  select: (variable: WarmingVariable) => void,
  clear: () => void,
  jump: (year: number) => void,
  swap: () => void,
  compareFoodPaths: () => void,
  replace: Replace,
  /** What the stories put at the place's top, and under its readings (#2394). */
  stories: { readonly offer: HTMLElement; readonly shelf: HTMLElement },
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
  const groups = evidence(jump, compareFoodPaths, replace);
  const root = element(
    'section',
    { class: 'place-plan', 'aria-label': 'Location outlook' },
    heading.root,
    stories.offer,
    note,
    single,
    compare.root,
    stories.shelf,
    ...groups.map((group) => group.root),
  );
  return {
    root,
    update(view, other) {
      heading.update(view);
      note.textContent = annualMap(view);
      for (const group of groups) group.update(view, other);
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
