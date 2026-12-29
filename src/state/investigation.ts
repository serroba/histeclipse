import { oneOf, type Param } from './slice';

// The URL keeps the investigation separate from the absolute time of the active
// candidate. Its minute follows both nights, even on the days-to-Passover scale.
// Each case supplies the years it can play and the extra fields following
// id:view:year:minute. The older "jerusalem" slug identifies the Babylon diary.
const CASES = {
  herod: {
    years: [4, 1],
    defaults: { minute: 180, sunset: false },
    days: true,
    parse: passover,
    format: passoverFields,
  },
  jerusalem: {
    years: [568, 588],
    defaults: { minute: 90, sunset: true, overlay: true },
    days: false,
    parse: diary,
    format: diaryFields,
  },
} as const;
const IDS = Object.keys(CASES) as (keyof typeof CASES)[];
const VIEWS = ['observer', 'compare', 'earth', 'days', 'evidence', 'guide'] as const;
/** Both cameras turn relative to their own target and share a field of view, in degrees. */
export interface PairPan {
  readonly azimuth: number;
  readonly altitude: number;
  readonly fov: number;
}

export interface Investigation {
  /** The observer follows a single body independently of the paired cameras. */
  readonly follow?: string | undefined;
  readonly target?: string | undefined;
  readonly pan?: PairPan | undefined;
  readonly id: keyof typeof CASES;
  readonly view: (typeof VIEWS)[number];
  /** Candidate year BCE. */
  readonly candidate: number;
  /** Minutes from sunset, or from three hours before maximum. */
  readonly minute: number;
  readonly sunset: boolean;
  readonly reading: 8 | 9;
  readonly day: number;
  readonly short: boolean;
  readonly chapter?: string;
  readonly overlay?: boolean;
  readonly durations?: readonly number[] | undefined;
  readonly shifts?: readonly number[] | undefined;
}

export function initialInvestigation(id: Investigation['id']): Investigation {
  const { years, defaults } = CASES[id];
  return {
    id,
    view: 'observer',
    candidate: years[0],
    reading: 9,
    day: 0,
    short: false,
    ...defaults,
  };
}

function whole(text: string, min: number, max: number): number {
  const n = Number(text);
  if (!/^-?\d+$/.test(text) || n < min || n > max) throw new Error('invalid number of days');
  return n;
}

/** Up to three days either side of the published Passover, or of the one a month
 * of 30 days away. In 4 BCE a month earlier is the night of the eclipse. */
function shiftList(raw: string): number[] {
  const values = list(raw, 2, -33, 33);
  if (values.some((v, i) => Math.abs(v - Math.round(v / 30) * 30) > 3 || (i === 0 && v < -3)))
    throw new Error('invalid Passover shift');
  return values;
}

function list(raw: string, count: number, min: number, max: number): number[] {
  const values = raw.split(',');
  if (values.length !== count) throw new Error('invalid schedule length');
  return values.map((v) => whole(v, min, max));
}

// Herod adds the alignment, the day from the eclipse and the schedule. A dash
// stands in for unchanged event durations when only Passover dates moved.
function passover(fields: string[]) {
  const [align = 'peak', day = '0', preset = 'published', durations, shifts, extra] = fields;
  if (extra !== undefined) throw new Error('unexpected schedule fields');
  return {
    sunset: oneOf(align, ['peak', 'sunset'], 'alignment') === 'sunset',
    day: whole(day, 0, 125),
    short: oneOf(preset, ['published', 'short'], 'schedule') === 'short',
    ...(durations === undefined || durations === '-'
      ? {}
      : { durations: list(durations, 11, 0, 90) }),
    ...(shifts === undefined ? {} : { shifts: shiftList(shifts) }),
  };
}

function passoverFields({ sunset, day, short, durations, shifts }: Investigation): string[] {
  const fields = [sunset ? 'sunset' : 'peak', String(day), short ? 'short' : 'published'];
  if (durations || shifts) fields.push(durations?.join(',') ?? '-');
  if (shifts) fields.push(shifts.join(','));
  return fields;
}

function diary(fields: string[]) {
  const [reading = '9', marks = 'on', chapter, extra] = fields;
  if (extra !== undefined) throw new Error('unexpected diary fields');
  return {
    ...(chapter === undefined
      ? {}
      : {
          chapter: oneOf(
            chapter,
            ['question', 'tablet', 'skies', 'evidence', 'assumptions', 'conclusion'] as const,
            'diary chapter',
          ),
        }),
    reading: oneOf(reading, ['8', '9'], 'night') === '8' ? 8 : 9,
    overlay: oneOf(marks, ['on', 'off'], 'overlay') === 'on',
  } as const;
}

function diaryFields({ reading, overlay, chapter }: Investigation): string[] {
  return [
    String(reading),
    overlay === false ? 'off' : 'on',
    ...(chapter !== undefined ? [chapter] : []),
  ];
}

const DIARY_TARGETS = ['Moon', 'BetaVirginis', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

function targetName(id: Investigation['id'], body: string) {
  const name = oneOf(body, id === 'herod' ? ['Moon'] : DIARY_TARGETS, 'sky target');
  return name === 'BetaVirginis' ? 'β Virginis' : name;
}

function targetKey(name: string) {
  return name === 'β Virginis' ? 'BetaVirginis' : name;
}

function angle(raw: string, min: number, max: number) {
  const value = Number(raw);
  if (!/^-?\d{1,3}(?:\.\d+)?$/.test(raw) || value < min || value > max)
    throw new Error('invalid paired sky angle');
  return value;
}

// A tagged suffix leaves both the schedule's optional fields and old diary links intact.
function pairedSky(id: Investigation['id'], aim: string | undefined) {
  if (aim === undefined) return {};
  const [body = '', ...offsets] = aim.split(',');
  const target = targetName(id, body);
  const tracked = target === 'Moon' ? {} : { target };
  if (!offsets.length) return tracked;
  const [azimuth = '', altitude = '', fov = ''] = offsets;
  if (offsets.length !== 3) throw new Error('expected a paired sky direction and field of view');
  return {
    ...tracked,
    pan: {
      azimuth: angle(azimuth, -360, 360),
      altitude: angle(altitude, -120, 120),
      // The eclipse starts closer than the ordinary sky's one-degree zoom limit.
      fov: angle(fov, 0.8, 120),
    },
  };
}

function aimFields({ target, pan }: Investigation): string[] {
  if (target === undefined && !pan) return [];
  const name = targetKey(target ?? 'Moon');
  const fields = pan ? [pan.azimuth, pan.altitude, pan.fov].map((n) => Number(n.toFixed(6))) : [];
  return ['aim', [name, ...fields].join(',')];
}

function suffix(fields: string[], key: string) {
  if (fields.at(-2) === key) return fields.splice(-2)[1];
  return undefined;
}

export const investigationParam: Param<Investigation | null> = {
  key: 'investigation',
  parse(raw) {
    const fields = raw.split(':');
    const follow = suffix(fields, 'follow');
    const aim = suffix(fields, 'aim');
    const [name = '', page = 'observer', year, offset, ...options] = fields;
    const id = oneOf(name, IDS, 'investigation');
    const record = CASES[id];
    const view = oneOf(page, VIEWS, 'investigation view');
    const base = initialInvestigation(id);
    if (view === 'days' && !record.days) throw new Error('no daily schedule for this record');
    const candidate = Number(
      oneOf(year ?? String(base.candidate), record.years.map(String), 'candidate year'),
    );
    if (follow !== undefined && (view !== 'observer' || id !== 'jerusalem'))
      throw new Error('only the Babylon observer can follow a body');
    const settings = {
      ...base,
      ...record.parse(options),
      ...pairedSky(id, aim),
      ...(follow === undefined ? {} : { follow: targetName(id, follow) }),
    };
    const minutes = offset ?? String(base.minute);
    if (!/^\d{1,4}(?:\.\d+)?$/.test(minutes) || Number(minutes) > (settings.sunset ? 1440 : 360))
      throw new Error('expected a minute within the observing window');
    return { ...settings, view, candidate, minute: Number(minutes) };
  },
  format(value) {
    if (!value) return null;
    const { id, view, candidate, minute } = value;
    return [
      id,
      view,
      candidate,
      Number(minute.toFixed(3)),
      ...CASES[id].format(value),
      ...aimFields(value),
      ...(value.follow !== undefined ? ['follow', targetKey(value.follow)] : []),
    ].join(':');
  },
};

/** A new investigation stop in browser history and My journey. Scrubbing stays at this stop. */
export function changedStudy(before: Investigation | null, after: Investigation | null): boolean {
  return (
    before?.id !== after?.id ||
    before?.view !== after?.view ||
    before?.candidate !== after?.candidate ||
    before?.chapter !== after?.chapter ||
    before?.reading !== after?.reading
  );
}
