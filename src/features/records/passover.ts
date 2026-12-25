import { calendarDateOf, julianDay } from '../../time/julianDay';
import { astronomicalYear } from '../../time/year';
import { civilDateText } from './verdictText';

export interface Stage {
  title: string;
  section: string;
  detail: string;
  days: number;
  compressed: number;
  stated?: boolean;
}

// Antiquities 17.167–213. The first schedule follows Steinmann, tables 1–2.
// The compact schedule is a sensitivity test, not a claim about travel speeds.
export const stages: readonly Stage[] = [
  {
    title: 'Herod’s illness worsens',
    section: '168–171',
    days: 1,
    compressed: 1,
    detail:
      'Herod’s symptoms worsen and his physicians try remedies. The account gives no length for this treatment.',
  },
  {
    title: 'Journey to Callirrhoe',
    section: '171',
    days: 3,
    compressed: 1,
    detail:
      'Herod crosses the Jordan to reach the hot springs. His condition and the route affect the travel time.',
  },
  {
    title: 'Treatment at the springs',
    section: '171–173',
    days: 1,
    compressed: 1,
    detail:
      'Herod bathes in the springs. A treatment with warm oil leaves him faint. He revives and orders gifts to his soldiers and friends.',
  },
  {
    title: 'Return to Jericho',
    section: '173–174',
    days: 3,
    compressed: 1,
    detail: 'Herod returns to Jericho. The return journey has its own allowance.',
  },
  {
    title: 'Leaders summoned',
    section: '174–181',
    days: 6,
    compressed: 3,
    detail:
      'Leading men travel from across the country and are confined in the hippodrome. Herod asks Salome and Alexas to have them killed when he dies.',
  },
  {
    title: 'Antipater executed',
    section: '182–187',
    days: 1,
    compressed: 1,
    detail:
      'Letters arrive from Rome. A cousin stops Herod from stabbing himself. Antipater mistakes the commotion for his father’s death and seeks release. The jailer reports him and Herod orders his execution. No new round trip to Rome is assumed.',
  },
  {
    title: 'Herod dies',
    section: '188–191',
    days: 5,
    compressed: 5,
    stated: true,
    detail:
      'Herod revises his will. Josephus places his death five days after Antipater’s execution. The will falls inside those five days.',
  },
  {
    title: 'Funeral and burial',
    section: '192–199',
    days: 5,
    compressed: 2,
    detail:
      'Salome and Alexas free the captives. The death is announced, the will is read and soldiers acclaim Archelaus. The funeral procession takes Herod to Herodium for burial.',
  },
  {
    title: 'Mourning ends',
    section: '200',
    days: 7,
    compressed: 7,
    stated: true,
    detail:
      'Archelaus mourns until the seventh day. Here we allow seven days after burial. Counting the burial day as day one would shorten the interval by a day.',
  },
  {
    title: 'Memorial meal',
    section: '200',
    days: 1,
    compressed: 0,
    detail:
      'Archelaus gives a meal for the people. Set this to zero if it falls on the last day of mourning.',
  },
  {
    title: 'Petitions and protests',
    section: '200–212',
    days: 7,
    compressed: 2,
    detail:
      'Archelaus addresses the crowd at the Temple. People petition for tax relief and releases. Protesters demand punishment for the deaths of the teachers and a new high priest. Repeated attempts to calm them fail.',
  },
];

function candidate(year: number, month: number, day: number, interval: number) {
  const start =
    julianDay(calendarDateOf(astronomicalYear(1 - year), month, day, 'julian')) - 1721424.5;
  return { year, start, interval };
}

export const candidates = [candidate(4, 3, 13, 29), candidate(1, 1, 10, 92)] as const;

/** A shift holds whole lunar months of 30 days plus up to three single days. */
export const MONTH = 30;
export function monthOf(shift: number): number {
  return Math.round(shift / MONTH) || 0;
}

// The Sun's sign at each proposed Passover. The equinox fell on 23 March and
// the Sun left Aries on 23 April (Julian) in both years. In 4 BCE a month
// earlier is the full moon of the eclipse itself, so it is not a candidate.
const signs: readonly (readonly { month: number; sign: string }[])[] = [
  [
    { month: 0, sign: 'Aries' },
    { month: 1, sign: 'Taurus' },
  ],
  [
    { month: -1, sign: 'Pisces' },
    { month: 0, sign: 'Aries' },
    { month: 1, sign: 'Taurus' },
  ],
];
export function monthChoices(index: number): readonly { month: number; sign: string }[] {
  return signs[index] ?? [];
}

export function shortDate(date: number): string {
  return civilDateText(date).split(' ').slice(0, 2).join(' ');
}

export interface Schedule {
  year: number;
  dates: number[];
  passover: number;
  available: number;
  remaining: number;
  firstLate: Stage | undefined;
}

export function schedule(days: readonly number[], shift: readonly number[]): Schedule[] {
  if (days.length !== stages.length || days.some((d) => !Number.isInteger(d) || d < 0))
    throw new RangeError('Use whole days for every stage.');
  return candidates.map(({ year, start, interval }, index) => {
    const dates = [start];
    let cursor = start;
    stages.forEach((stage, i) => {
      cursor += stage.stated === true ? stage.days : (days[i] ?? stage.days);
      dates.push(cursor);
    });
    const available = interval + (shift[index] ?? 0);
    const passover = start + available;
    return {
      year,
      dates,
      passover,
      available,
      remaining: passover - cursor,
      firstLate: stages.find((_, i) => (dates[i + 1] ?? start) >= passover),
    };
  });
}
