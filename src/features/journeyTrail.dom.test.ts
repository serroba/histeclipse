// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { arrivalSearch } from '../explore/destinations';
import { parseViewState } from '../state/url';
import { describeStop, journeyLog, readStops, type Stop } from './journeyStops';
import { currentStop, journeyTrail } from './journeyTrail';

const state = (query: string) => parseViewState(query, new Date()).state;
const study = (value: string) =>
  state('loc=12,56&cam=23,45,2&search=private&investigation=' + value);
function stop(query: string) {
  const result = currentStop(study(query));
  if (!result) throw new Error('Missing stop');
  return result;
}

afterEach(() => {
  sessionStorage.clear();
});

it('keeps the latest clock frame in memory until leaving and skips the unresolved link', () => {
  const record = vi.fn();
  const trail = journeyTrail(record);
  trail.track(state('investigation=herod:compare'));
  trail.flush();
  trail.track(state(''));
  expect(record).not.toHaveBeenCalled();
  for (const minute of [100, 104, 121.25]) trail.track(study('herod:compare:4:' + String(minute)));
  expect(record).not.toHaveBeenCalled();
  trail.track(study('herod:compare:1:122'));
  expect(record).toHaveBeenCalledExactlyOnceWith(stop('herod:compare:4:121.25'));
  trail.track(study('herod:days:1:122:peak:27'));
  trail.track(study('herod:days:1:122:peak:28'));
  trail.track(state(''));
  trail.flush();
  expect(record).toHaveBeenCalledTimes(3);
  expect(record).toHaveBeenLastCalledWith(stop('herod:days:1:122:peak:28'));
});

it('remembers the exact Passover schedule and the night behind the timeline without the surrounding URL', () => {
  const code = 'herod:days:1:108.125:sunset:27:short:1,2,3,4,5,6,7,8,9,10,11:-1,2';
  const saved = stop(code);
  expect(saved.query).toBe('investigation=' + code);
  expect(describeStop(saved)).toBe('1 BCE · Day 27');
  const visit = stop('jerusalem:evidence:568:74.5:8:off:tablet');
  expect(visit.title).toBe('Babylon · The tablet');
  expect(describeStop(visit)).toContain('Nisannu 8');
  expect(stop('jerusalem:evidence:568').title).toContain('The question');
  expect(stop('herod:evidence:4').title).toContain('Herod');
  expect(describeStop(stop('herod:guide:4:9:peak:8'))).toContain('Day 8');
  expect(describeStop(stop('jerusalem:compare:588:88:8:off'))).toContain('Tablet marks off');
  const entries = [saved, visit];
  expect(readStops(JSON.stringify(entries), 6)).toEqual(entries);
  expect(state(saved.query).investigation).toEqual(study(code).investigation);
  expect(state(visit.query).investigation).toEqual(
    study('jerusalem:evidence:568:74.5:8:off:tablet').investigation,
  );
});

it('does not accept a location, a marker, repeated fields or a different clock in a shared sky stop', () => {
  const valid = stop('herod:observer:4');
  const queries = [
    '&cam=10,20,2',
    '&loc=34,45',
    '&ma=66',
    '&layers=',
    '&' + valid.query,
    '&q=private',
  ];
  const invalid = queries.map((extra) => ({ ...valid, query: valid.query + extra }));
  expect(
    readStops(
      JSON.stringify([...invalid, { ...valid, find: 'dinosaurs:tanis-spring' }, valid]),
      12,
    ),
  ).toEqual([valid]);
});

it('combines ticks, keeps saved moments fixed and never merges different reading choices', () => {
  const log = journeyLog(() => sessionStorage);
  const first = stop('jerusalem:compare:568:90:9:on');
  const selected = stop('jerusalem:compare:568:95:9:on');
  const later = stop('jerusalem:compare:568:104:9:off');
  const eighth = stop('jerusalem:compare:568:104:8:off');
  log.record(first);
  log.record(selected);
  expect(log.list()).toEqual([selected]);
  log.record(selected, true);
  log.record(later);
  log.record(eighth);
  expect(journeyLog(() => sessionStorage).list()).toEqual([selected, later, eighth]);
  log.clear();
  expect(log.list()).toEqual([]);
});

it('keeps the dinosaur map and its last camera, habitat and impact through a trip to a sky', () => {
  const stops: Stop[] = [];
  const trail = journeyTrail((item) => {
    stops.push(item);
  });
  const map = state(arrivalSearch('?explore=age-of-dinosaurs'));
  const rex = state(arrivalSearch('?explore=tyrannosaurus'));
  const impact = state(arrivalSearch('?explore=chicxulub'));
  trail.track(map);
  trail.track({ ...map, camera: { ...map.camera, distance: 5 } });
  trail.track(rex);
  trail.track({ ...rex, layers: new Set([...rex.layers, 'temperature']) });
  trail.track(impact);
  trail.track(study('herod:earth'));
  trail.flush();
  expect(stops.map((s) => s.title)).toEqual([
    'Age of dinosaurs',
    'Tyrannosaurus',
    'Dinosaur habitat',
    'Chicxulub',
    'Jerusalem · Earth',
  ]);
  expect(readStops(JSON.stringify(stops), 6)).toEqual(stops);
  const back = state(stops[0]?.query ?? '');
  expect(back.explore).toBe('age-of-dinosaurs');
  expect(back.camera.distance).toBe(5);
  expect(currentStop({ ...rex, ma: 60 })?.title).toBe('Fossil view');
  expect(
    currentStop(state('ma=70&scale=all&layers=fossils&explore=tyrannosaurus&finds=dinosaurs:52'))
      ?.title,
  ).toBe('Dinosaur fossil');
  expect(currentStop(state('lineages=3d:dinosaurs:38613@70'))).toBeUndefined();
});
