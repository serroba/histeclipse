/**
 * How a date was found (#1485): one set of dating methods for everything on the time line, each
 * with what it is, how far it reaches and the sources it rests on, and the words each layer's
 * source uses for them read as methods. A record's card lists its methods; each opens a card of
 * its own, "How was this dated?". The methods' words are content, in datingMethods.json.
 */

import methodsJson from './datingMethods.json' with { type: 'json' };
import { quotedText, type Quoted } from './quoted';
import { SOURCES, type SourceId } from './registry';

export type MethodId = keyof typeof methodsJson;

/** One part of a clock's explainer (#1484): a claim in the site's words, and its source's own. */
export interface ExplainerPart extends Quoted {
  readonly text: string;
}

/**
 * A clock told the same way as every other (#1484): what starts it, what ticks, what the
 * laboratory measures, what can go wrong, and a place on the globe it dated. Its reach is the
 * method's `reaches`, and its sources the method's `sources`, which hold every part's.
 */
interface Explainer {
  readonly starts: ExplainerPart;
  readonly ticks: ExplainerPart;
  readonly measured: ExplainerPart;
  readonly wrong: ExplainerPart;
  readonly example: ExplainerPart;
}

export interface DatingMethod {
  readonly name: string;
  /** A clock measures time; a basis says how a date is known without one (a record, a context). */
  readonly kind: 'clock' | 'basis';
  readonly how: string;
  /** How far back it reaches, as a source states it; absent where none has been checked. */
  readonly reaches?: string;
  readonly sources: readonly SourceId[];
  /** The clock told part by part, each part quoted from its source; absent until it is. */
  readonly explainer?: Explainer;
}

// Content in datingMethods.json; datingMethods.test.ts checks every entry's shape and sources.
export const METHODS = methodsJson as Readonly<Record<MethodId, DatingMethod>>;

export const METHOD_IDS = Object.keys(METHODS) as readonly MethodId[];

/**
 * The Smithsonian GVP's evidence categories, as methods. Every category the file can hold is
 * here, so a new one fails the test rather than going unexplained; a few the site has no card
 * for (lichen growth, polonium–lead) read as none.
 */
const VOLCANO_EVIDENCE: Readonly<Record<string, readonly MethodId[]>> = {
  'Chem/Bio: Hydration Rind': ['obsidian'],
  'Chem/Bio: Lichenometry': [],
  'Correlation: Anthropology': ['context'],
  'Correlation: Magnetism': ['archaeomagnetism'],
  'Correlation: Tephrochronology': ['tephra'],
  'Isotopic: 14C (calibrated)': ['radiocarbon'],
  'Isotopic: 14C (uncalibrated)': ['radiocarbon'],
  'Isotopic: Ar/Ar': ['ar-ar'],
  'Isotopic: Cosmic Ray Exposure': ['cosmogenic'],
  'Isotopic: K/Ar': ['k-ar'],
  'Isotopic: Po-Pb': [],
  'Isotopic: Uranium-series': ['u-th'],
  'Observations: Aviation': ['record'],
  'Observations: Hydrophonic': ['record'],
  'Observations: Photo / Video': ['record'],
  'Observations: Reported': ['record'],
  'Observations: Satellite (infrared)': ['record'],
  'Observations: Satellite (visual)': ['record'],
  'Observations: Seismicity': ['record'],
  'Radiogenic: Fission track': ['fission-track'],
  'Radiogenic: Thermoluminescence': ['tl'],
  'Sidereal: Dendrochronology': ['dendro'],
  'Sidereal: Ice Core': ['ice-layers'],
  'Sidereal: Varve Count': ['varves'],
  Uncertain: ['unknown'],
};

/** The categories the GVP mapping knows: what the test holds the served file to. */
export const VOLCANO_EVIDENCE_KNOWN: readonly string[] = Object.keys(VOLCANO_EVIDENCE);

/** How a GVP eruption was dated, as methods: none where the category has no card. */
export function methodsOfVolcanoEvidence(evidence: string | null): readonly MethodId[] {
  if (evidence === null) return ['unknown'];
  return VOLCANO_EVIDENCE[evidence] ?? [];
}

/**
 * How an AADR person was dated, as methods, from the database's own words: its two common
 * answers, then its prefixes. A one-off note in other words reads as none, and the card shows it
 * as the AADR wrote it.
 */
export function methodsOfGenomeDating(howDated: string | null): readonly MethodId[] {
  if (howDated === null) return ['unknown'];
  if (howDated === 'radiocarbon on the remains') return ['radiocarbon'];
  if (howDated === 'archaeological context' || howDated.startsWith('Archaeological:'))
    return ['context'];
  if (
    /^Method: (Tethering to radiocarbon|Radiocarbon dated close genetic relatives)/.test(howDated)
  )
    return ['genetic-links', 'radiocarbon'];
  if (howDated.startsWith('Genetic:')) return ['genetic-links'];
  if (howDated.startsWith('Known:') || howDated.startsWith('Historical:')) return ['record'];
  return [];
}

/** A data file's method ids as methods: its test holds them to the registry, so none is dropped. */
export function knownMethods(ids: readonly string[]): readonly MethodId[] {
  return ids.filter((id): id is MethodId => Object.hasOwn(METHODS, id));
}

/** How many of a record's parts each method dated, most first, then in the registry's order. */
export function tallyMethods(each: readonly (readonly MethodId[])[]): readonly {
  readonly method: MethodId;
  readonly count: number;
}[] {
  const counts = new Map<MethodId, number>();
  for (const methods of each) {
    for (const method of new Set(methods)) counts.set(method, (counts.get(method) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([method, count]) => ({ method, count }))
    .sort(
      (a, b) => b.count - a.count || METHOD_IDS.indexOf(a.method) - METHOD_IDS.indexOf(b.method),
    );
}

/** A method's card: what it is, how far it reaches, what the record's source said, and where to read. */
export interface MethodCard {
  readonly title: string;
  readonly facts: readonly (readonly [string, string])[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  readonly note: string;
}

type Fact = readonly [string, string];

const part = (label: string, { text, ...quoted }: ExplainerPart): Fact => [
  label,
  `${text} ${quotedText(quoted)}`,
];

/** What the method's card says of it: its explainer's parts, with its reach among them, or its reach alone. */
function methodFacts({ reaches, explainer }: DatingMethod): readonly Fact[] {
  const reach: readonly Fact[] = reaches === undefined ? [] : [['Reaches', reaches]];
  if (explainer === undefined) return reach;
  return [
    part('What starts the clock', explainer.starts),
    part('What ticks', explainer.ticks),
    part('What is measured', explainer.measured),
    ...reach,
    part('What can go wrong', explainer.wrong),
    part('On the globe', explainer.example),
  ];
}

/** A method's card on its own, opened from the time ladder (#1486): what it counts, and where to read. */
export function aboutMethod(method: MethodId): MethodCard {
  const { name, how, sources } = METHODS[method];
  return {
    title: `${name}: how it dates`,
    facts: methodFacts(METHODS[method]),
    links: sources.map((id) => ({ label: SOURCES[id].name, href: SOURCES[id].url })),
    note: how,
  };
}

/**
 * The card "How was this dated?" for a method, opened from a record: `said` is how the record's
 * own source put it, `of` what it dated ("3 of these eruptions").
 */
export function methodCard(method: MethodId, of: string, said?: string): MethodCard {
  const { name, how, sources } = METHODS[method];
  return {
    title: `How was this dated? ${name}`,
    facts: [
      ['Dated', of],
      ...(said === undefined ? [] : [['As the source puts it', said] as const]),
      ...methodFacts(METHODS[method]),
    ],
    links: sources.map((id) => ({ label: SOURCES[id].name, href: SOURCES[id].url })),
    note: how,
  };
}
