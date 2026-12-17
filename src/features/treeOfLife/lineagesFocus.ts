/** A selected branch offers two journeys. Only the oldest record changes the age. */
import {
  ancestry,
  isGenus,
  isWithin,
  type Lineage,
  type TrackPoint,
  type Place,
} from '../../data/lineages';
import { findsAt, findsOf, oldestFinds } from '../../data/fossilFinds';
import type { FossilFinds, LineagesView } from '../../state/viewState';
import { elementAt } from '../../util/arrays';
import { element } from '../../ui/dom';
import type { Loaded } from './lineagesTree';
import { capital, pickedKind, span } from './lineagesWords';

export type OpenGlobe = (
  ma: number,
  where: Place | null,
  finds: FossilFinds,
  play: boolean,
) => void;

export function describeLineage(
  focus: HTMLElement,
  data: Pick<Loaded, 'lineages' | 'genera' | 'starts' | 'oldest' | 'youngest'>,
  index: number | undefined,
  onRequest: (view: LineagesView) => void,
  moment: () => { at: number; site: number | undefined; playing: boolean },
  onGlobe: OpenGlobe,
): ((ma: number) => void) | undefined {
  if (index === undefined) {
    focus.replaceChildren(
      element(
        'p',
        { class: 'stage-note' },
        `${data.lineages.name}: ${data.genera.length.toLocaleString('en')} genera, ${span(data.oldest, data.youngest)}. Pick a spoke, a dot or a name round the rim to follow it.`,
      ),
    );
    return;
  }
  const node = elementAt(data.lineages.nodes, index);
  const line = ancestry(data.lineages, index);
  const choose = (pick: number): void => {
    onRequest({ group: data.lineages.id, pick, at: moment().at });
  };
  const crumbs = element(
    'ol',
    { class: 'tree-lineage', 'aria-label': 'Its line back to the group' },
    ...line.map((each) => {
      const button = element('button', { type: 'button', class: 'tree-crumb' }, each.name);
      button.addEventListener('click', () => {
        choose(each.pbdb);
      });
      return element('li', {}, button);
    }),
  );
  const evidence = element('p', { class: 'stage-note', 'data-testid': 'lineage-evidence' });
  const sites = findsOf(data.lineages, index);
  const start = oldestFinds(sites) ?? elementAt(data.starts, index);
  const finds = { group: data.lineages.id, pbdb: node.pbdb };
  const here = element(
    'button',
    { type: 'button', class: 'why-all' },
    'Show this moment on the globe',
  );
  here.addEventListener('click', () => {
    const { at, site, playing } = moment();
    const available = findsAt(sites, at, data.lineages.stepMa).sites;
    const chosen = site === undefined ? undefined : node.track[site];
    if (site !== undefined && chosen && available.includes(chosen)) {
      onGlobe(at, chosen, { ...finds, site }, playing);
    } else {
      onGlobe(at, oldestFinds(available), finds, playing);
    }
  });
  const label = `Oldest finds on the globe, ${String(Math.round(start.ma))} million years ago`;
  const globe = element('button', { type: 'button', class: 'why-all' }, label);
  globe.addEventListener('click', () => {
    moment();
    onGlobe(start.ma, start, finds, false);
  });
  const more = element(
    'a',
    {
      class: 'why-all',
      href: `https://paleobiodb.org/classic/basicTaxonInfo?taxon_no=${String(node.pbdb)}`,
      target: '_blank',
      rel: 'noopener',
    },
    'Its page in the Paleobiology Database',
  );
  const kind = pickedKind(data.lineages, data.genera, node);
  focus.replaceChildren(
    element('h3', {}, node.name),
    element('p', { class: 'stage-note' }, `${kind}. ${capital(span(node.first, node.last))}.`),
    crumbs,
    relativePicker(data, node, line, choose),
    evidence,
    element('div', { class: 'why-actions' }, here, globe, more),
  );
  return intervalEvidence(evidence, node, sites, data.lineages.stepMa);
}

function relativePicker(
  data: Pick<Loaded, 'lineages' | 'genera'>,
  node: Lineage,
  line: readonly Lineage[],
  choose: (pick: number) => void,
): HTMLElement {
  const relatives = element('div', { class: 'lineage-relatives' });
  // Use the whole family even where PBDB places tribes between it and a genus.
  const branch = isGenus(node)
    ? (line.findLast((each) => each.rank === 'family') ?? line.at(-2))
    : node;
  if (branch) {
    const options = data.genera
      .map((i) => elementAt(data.lineages.nodes, i))
      .filter(
        (each) => each.index !== node.index && isWithin(data.lineages, each.index, branch.index),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
    if (options.length) {
      const label = `Explore genera in ${branch.name}`;
      const select = element(
        'select',
        { 'aria-label': label },
        element('option', { value: '' }, label),
        ...options.map((each) => element('option', { value: String(each.pbdb) }, each.name)),
      );
      select.addEventListener('change', () => {
        if (select.value) choose(Number(select.value));
      });
      relatives.append(select);
    }
  }
  return relatives;
}

function intervalEvidence(
  evidence: HTMLElement,
  node: Lineage,
  sites: readonly TrackPoint[],
  stepMa: number,
): (ma: number) => void {
  // Playback changes the evidence only when the cursor enters another map interval.
  let previous: number | undefined;
  return (ma) => {
    const step = Math.round(ma / stepMa) * stepMa;
    if (step === previous) return;
    previous = step;
    const records = findsAt(sites, ma, stepMa);
    const count = records.sites.length;
    const interval = `${String(stepMa)}-million-year interval centred on ${String(step)} Ma`;
    evidence.textContent = count
      ? `${node.name} · ${String(count)} mapped ${count === 1 ? 'site' : 'sites'} in the ${interval}. These are fossil records grouped by age.`
      : `No mapped finds for ${node.name} in the ${interval}. ${records.nearest === null ? 'No sites are available.' : `Nearest recorded interval: ${String(records.nearest)} Ma.`} A span between finds does not establish presence here.`;
  };
}

export function showLegend(
  legend: HTMLElement,
  data: Pick<Loaded, 'heads' | 'colour' | 'lineages'>,
): void {
  legend.replaceChildren(
    ...data.heads.flatMap((head, colour) => [
      element('span', { class: `stage-key-swatch lineage-swatch-${String(colour)}` }),
      elementAt(data.lineages.nodes, head).name,
    ]),
    ...(data.colour.some((colour, index) => colour === -1 && index > 0)
      ? [element('span', { class: 'stage-key-swatch lineage-swatch-other' }), 'Others']
      : []),
  );
}
