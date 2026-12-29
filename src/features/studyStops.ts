import { investigationParam, type Investigation } from '../state/investigation';
import { formatLook } from '../state/url';
import type { SkyLook } from '../state/viewState';
import type { Stop } from './journeyStops';

const views = {
  observer: 'Observer’s sky',
  compare: 'Compare nights',
  earth: 'Earth',
  days: 'Days to Passover',
  evidence: 'Evidence',
  guide: 'Event durations',
};

const chapters: Record<string, string> = {
  question: 'The question',
  tablet: 'The tablet',
  skies: 'The two skies',
  evidence: 'Diary evidence',
  assumptions: 'Clock and calendar',
  conclusion: 'Conclusion',
};

function studyTitle(input: Investigation) {
  const view = views[input.view];
  if (input.id === 'herod')
    return 'Jerusalem · ' + (input.view === 'evidence' ? 'Herod’s eclipse evidence' : view);
  const reading = input.view === 'guide' || input.view === 'evidence';
  return 'Babylon · ' + (reading ? (chapters[input.chapter ?? 'question'] ?? view) : view);
}

// The case reconstructs its own observing site and absolute time. A journey never
// needs to copy the reader's location or the rest of the current URL into a study.
export function studyStop(input: Investigation, look?: SkyLook): Stop {
  const facing = input.view === 'observer' && look ? '&look=' + formatLook(look) : '';
  return {
    title: studyTitle(input),
    query: investigationParam.key + '=' + String(investigationParam.format(input)) + facing,
    find: '',
  };
}

export function describeStudy(input: Investigation): string {
  const parts = [String(input.candidate) + ' BCE'];
  if (input.id === 'jerusalem') parts.push('Nisannu ' + String(input.reading));
  parts.push(clockLabel(input));
  if (input.id === 'jerusalem' && input.view === 'compare' && input.overlay === false)
    parts.push('Tablet marks off');
  const target = input.view === 'observer' ? input.follow : input.target;
  if (target !== undefined) parts.push('Following ' + target);
  if (input.pan && input.view !== 'observer') parts.push('Adjusted skies');
  return parts.join(' · ');
}

function elapsed(minutes: number): string {
  const rounded = Math.round(minutes);
  return (
    String(Math.floor(rounded / 60)) +
    'h ' +
    String(rounded % 60).padStart(2, '0') +
    'm after sunset'
  );
}

export function clockLabel(input: Investigation): string {
  if (input.view === 'days' || (input.view === 'guide' && input.id === 'herod'))
    return 'Day ' + String(input.day);
  if (input.sunset) return elapsed(input.minute);
  const offset = Math.round(input.minute) - 180;
  if (!offset) return 'Eclipse maximum';
  return String(Math.abs(offset)) + ' min ' + (offset < 0 ? 'before' : 'after') + ' peak';
}
