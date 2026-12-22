/**
 * The time ladder's card (#1486): a bar for each clock across the years it dates, on a scale from
 * one year ago to the age of the Earth, with the moment shown marked. Tapping a bar opens that
 * clock's card; each is a step under the drawing too, for those who cannot tap a picture. Each
 * reach is quoted from its source.
 */

import { METHODS, type MethodId } from '../sources/datingMethods';
import { readText } from '../sources/quoted';
import { SOURCES } from '../sources/registry';
import {
  EARTH,
  place,
  reaches,
  rungs,
  spanText,
  yearsText,
  type Rung,
} from '../sources/timeLadder';
import type { CardModel, MarkerCardContent, RelatedStep } from './markerCard';
import './timeLadder.css';

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 320;
const LEFT = 8;
const RIGHT = WIDTH - 8;
const TOP = 22;
const ROW = 20;
const BAR = 12;
/** The scale's marks, years: each power of ten, labelled. */
const MARKS: readonly (readonly [number, string])[] = [
  [1, '1'],
  [100, '100'],
  [10_000, '10k'],
  [1_000_000, '1M'],
  [100_000_000, '100M'],
  [EARTH.years, '4.55B'],
];

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
  text?: string,
): SVGElementTagNameMap[K] {
  const made = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  if (text !== undefined) made.textContent = text;
  return made;
}

const x = (years: number) => LEFT + (RIGHT - LEFT) * place(years);

export interface LadderOptions {
  /** The clock whose card it was opened from, marked. */
  readonly method?: MethodId;
  /** The moment shown, years ago, marked; absent where the record does not give one. */
  readonly now?: number;
  /** Open a clock's card. */
  readonly open: (method: MethodId) => void;
  /** The way back to where it was opened from. */
  readonly back?: RelatedStep;
}

/** The SVG of the ladder: a bar a rung, the scale beneath, the moment shown across. */
export function ladderSvg(options: LadderOptions): SVGSVGElement {
  const all = rungs();
  const bottom = TOP + ROW * all.length;
  const height = bottom + 24;
  const root = svg('svg', {
    viewBox: `0 0 ${String(WIDTH)} ${String(height)}`,
    class: 'ladder-drawing',
    'aria-hidden': 'true',
  });
  for (const [years, label] of MARKS)
    root.append(
      svg('line', { x1: x(years), x2: x(years), y1: TOP - 4, y2: bottom, class: 'ladder-grid' }),
      svg('text', { x: x(years), y: bottom + 14, class: 'ladder-mark' }, label),
    );
  all.forEach((rung, at) => {
    root.append(bar(rung, TOP + ROW * at, options));
  });
  if (options.now !== undefined) {
    const at = x(options.now);
    root.append(
      svg('line', { x1: at, x2: at, y1: TOP - 10, y2: bottom, class: 'ladder-now' }),
      svg('text', { x: at, y: TOP - 13, class: 'ladder-now-label' }, 'shown'),
    );
  }
  root.append(svg('text', { x: RIGHT, y: height - 2, class: 'ladder-axis' }, 'years ago'));
  return root;
}

function bar(rung: Rung, y: number, options: LadderOptions): SVGGElement {
  const { span } = rung;
  const from = x(span.from ?? 1);
  const to = x(span.to);
  const lit = options.now === undefined || reaches(span, options.now);
  const group = svg('g', {
    class: ['ladder-rung', rung.method === options.method ? 'is-picked' : '', lit ? '' : 'is-out']
      .filter((each) => each !== '')
      .join(' '),
    'data-method': rung.method,
  });
  group.append(
    svg('rect', {
      x: from,
      y,
      width: Math.max(to - from, 2),
      height: BAR,
      rx: 3,
      class: [
        'ladder-bar',
        span.from === null ? 'is-open-young' : '',
        span.rough === true || span.beyond === true ? 'is-open-old' : '',
      ]
        .filter((each) => each !== '')
        .join(' '),
    }),
    svg('text', { x: from + 4, y: y + BAR - 3, class: 'ladder-name' }, rung.name),
  );
  group.addEventListener('click', () => {
    options.open(rung.method);
  });
  return group;
}

/** The drawing in words. */
export function ladderLabel(now: number | undefined): string {
  const all = rungs();
  const shortest = all[0];
  const longest = all.at(-1);
  const can =
    now === undefined
      ? ''
      : ` At the moment shown, ${yearsText(now)} ago, ${String(all.filter((rung) => reaches(rung.span, now)).length)} of them reach it.`;
  return `${String(all.length)} clocks on a scale from one year to the age of the Earth, from ${shortest?.name ?? ''} to ${longest?.name ?? ''}.${can}`;
}

function ladderModel(options: LadderOptions): CardModel {
  return {
    label: ladderLabel(options.now),
    caption:
      'Each bar spans the years its clock can date, on a scale where each step is ten times older. A faded end is one its source gives in words, or not at all. Tap a bar for its clock.',
    mount(host) {
      const drawn = ladderSvg(options);
      host.append(drawn);
      return () => {
        drawn.remove();
      };
    },
  };
}

/** A rung in words, with its source's own: "1 year to 55,000 years: “…” (IntCal20, its title)". */
function rungFact(rung: Rung): [string, string] {
  const { span } = rung;
  return [
    rung.name,
    `${spanText(span)}: “${span.quote}” (${SOURCES[span.source].name}, ${readText(span.read)})`,
  ];
}

/** The ladder's card. */
export function ladderCard(options: LadderOptions): MarkerCardContent {
  const all = rungs();
  return {
    title: 'The time ladder: which clock reaches which years',
    facts: [
      ...all.map(rungFact),
      [
        'The age of the Earth',
        `${yearsText(EARTH.years)}: “${EARTH.quote}” (${SOURCES[EARTH.source].name}, ${readText(EARTH.read)})`,
      ],
    ],
    links: [...new Set([...all.map((rung) => rung.span.source), EARTH.source])].map((id) => ({
      label: SOURCES[id].name,
      href: SOURCES[id].url,
    })),
    note: 'Carbon-14 cannot date a dinosaur: after about 55,000 years too little is left to measure. Each clock reaches as far as what it counts lasts, and where two bars overlap, one can check the other. Obsidian hydration appears below without a bar because the rim alone gives no reliable age.',
    model: ladderModel(options),
    related: [
      ...all.map((rung): RelatedStep => ({
        label: `${rung.name}: ${spanText(rung.span)}`,
        explain: 'Its card: what it counts, and where to read.',
        run: () => {
          options.open(rung.method);
        },
      })),
      {
        label: METHODS.obsidian.name,
        explain: 'Unreliable as an absolute clock. Compare the same glass at two temperatures.',
        run: () => {
          options.open('obsidian');
        },
      },
      ...(options.back === undefined ? [] : [options.back]),
    ],
  };
}
