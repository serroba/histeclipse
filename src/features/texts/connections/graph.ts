import { referencesFor } from '../papers';
import { terms } from '../terms';
import type { Anchor, Passage } from '../../../text/passages';
import { astronomicalYear, formatYear } from '../../../time/year';

export type Kind = 'Topic' | 'View' | 'Event' | 'Paper' | 'Source' | 'Author';
export type Relation = 'citation' | 'reading' | 'credit' | 'layer' | 'similar';
export interface Link {
  to: Vertex;
  relation: Relation;
  label: string;
}
export interface Vertex {
  id: string;
  title: string;
  kind: Kind;
  text: string;
  url?: string;
  anchors: readonly Anchor[];
  links: Link[];
  date?: { value: number; label: string };
}
export type Graph = Map<string, Vertex>;

function dated(anchor?: Anchor): Pick<Vertex, 'date'> {
  if (!anchor) return {};
  const age = new URLSearchParams(anchor.view).get('ma');
  if (age !== null)
    return {
      date: { value: -Number(age) * 1e6, label: String(Number(Number(age).toFixed(3))) + ' Ma' },
    };
  const start = anchor.when?.[0];
  if (start !== undefined)
    return { date: { value: start, label: formatYear(astronomicalYear(start)) } };
  return {};
}

function link(a: Vertex, b: Vertex, relation: Relation, forward: string, reverse: string) {
  if (a.links.some((l) => l.to === b)) return;
  a.links.push({ to: b, relation, label: forward });
  b.links.push({ to: a, relation, label: reverse });
}

/** Only credit explicit bylines. A name is a search key, never a verified person identifier. */
export function bylines(name: string, citation: string): string[] {
  const prefix = citation.split(/\b(?:1[5-9]|20)\d\d/u, 1)[0] ?? '';
  const names = [
    ...prefix.matchAll(/(?:^|, | & | and )([\p{Lu}][\p{L}’'-]+), ((?:\p{Lu}\.\s*){1,4})/gu),
  ].map((m) => m[0].replace(/^(?:, | & | and )/u, '').trim());
  const short = /^(.+?) (?:1[5-9]|20)\d\d/u.exec(name)?.[1]?.replace(/ et al\.$/u, '') ?? '';
  for (const part of short.split(/, | & | and /u)) {
    if (
      /^\p{Lu}[\p{L}’'-]*\p{Ll}[\p{L}’'-]*$/u.test(part) &&
      !names.some((n) => n.startsWith(part + ','))
    )
      names.push(part);
  }
  return [...new Set(names)];
}

function authors(graph: Graph, paper: Vertex) {
  for (const name of bylines(paper.title, paper.text)) {
    const id = 'author:' + name;
    const author = graph.get(id) ?? {
      id,
      title: name,
      kind: 'Author',
      text: 'Papers with this name in the byline. Names can be shared by different people, and shortened references may omit coauthors.',
      anchors: [],
      links: [],
    };
    graph.set(id, author);
    link(paper, author, 'credit', 'Credits', 'Named on');
  }
}

function sources(graph: Graph, passages: readonly Passage[]) {
  for (const ref of referencesFor(passages)) {
    const source: Vertex = {
      id: ref.id,
      kind: ref.kind === 'paper' ? 'Paper' : 'Source',
      title: ref.name,
      text: ref.citation,
      url: ref.url,
      anchors: [],
      links: [],
    };
    if (!ref.destinations.length) continue;
    graph.set(ref.id, source);
    for (const { node, label, anchor, role } of ref.destinations) {
      const target = graph.get(node) ?? {
        id: node,
        kind: 'View',
        title: label.split(' · ')[0] ?? label,
        text: node.startsWith('planet:')
          ? 'Planetary system and measurements'
          : 'Geological period and evidence',
        anchors: [anchor],
        links: [],
        ...dated(anchor),
      };
      graph.set(node, target);
      if (role === 'Further reading')
        link(source, target, 'reading', 'Further reading for', 'Further reading');
      else link(source, target, 'citation', role ?? 'Used in', role ?? 'Cites');
    }
    if (source.kind === 'Paper') authors(graph, source);
  }
}

const GROUPS: Partial<Record<Passage['kind'], string>> = {
  animal: 'life',
  eclipse: 'eclipses',
  moon: 'moons',
  'dwarf-planet': 'dwarfPlanets',
  mission: 'spacecraft',
  telescope: 'telescopes',
  extinction: 'extinctions',
  'deep-sky': 'milkyWay',
};

function groups(graph: Graph, passages: readonly Passage[]) {
  for (const p of passages) {
    const child = graph.get(p.id);
    if (!child || p.kind === 'why') continue;
    const params = new URLSearchParams(child.anchors[0]?.view);
    const layers = GROUPS[p.kind] ?? params.get('layers');
    for (const key of layers?.split(',') ?? []) {
      const parent = graph.get('why:' + key);
      if (parent) link(child, parent, 'layer', 'Part of', 'Includes');
    }
  }
}

export function buildGraph(passages: readonly Passage[]): Graph {
  const graph: Graph = new Map();
  for (const p of passages) {
    const kind =
      p.kind === 'why'
        ? 'Topic'
        : p.kind === 'eclipse' || p.kind === 'extinction'
          ? 'Event'
          : 'View';
    graph.set(p.id, {
      id: p.id,
      title: p.title,
      kind,
      text: p.text,
      anchors: p.anchors,
      links: [],
      ...dated(p.anchors[0]),
    });
  }
  sources(graph, passages);
  groups(graph, passages);
  return graph;
}

export function finder(graph: Graph): (query: string) => Vertex[] {
  const entries = Array.from(graph.values(), (node) => ({
    node,
    title: terms(node.title).join(' '),
    body: terms(node.text + ' ' + (node.url ?? '')).join(' '),
  }));
  return (query) => {
    const tokens = terms(query);
    if (!tokens.length) return [];
    const phrase = tokens.join(' ');
    const hits: { node: Vertex; score: number }[] = [];
    for (const { node, title, body } of entries) {
      const direct = tokens.every((t) => title.includes(t));
      if (!direct && !tokens.every((t) => title.includes(t) || body.includes(t))) continue;
      const score =
        (title === phrase ? 100 : title.includes(phrase) ? 70 : direct ? 45 : 0) +
        (node.kind === 'Topic' ? 10 : 0) +
        (node.kind === 'Paper' ? 4 : 0);
      hits.push({ node, score });
    }
    return hits
      .sort((a, b) => b.score - a.score || a.node.title.length - b.node.title.length)
      .slice(0, 20)
      .map((h) => h.node);
  };
}
