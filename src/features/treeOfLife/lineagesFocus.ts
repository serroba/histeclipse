/** A selected branch offers two journeys. Only the oldest record changes the age. */
import { ancestry, type Place } from '../../data/lineages';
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
): void {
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
  const crumbs = element(
    'ol',
    { class: 'tree-lineage', 'aria-label': 'Its line back to the group' },
    ...line.map((each) => {
      const button = element('button', { type: 'button', class: 'tree-crumb' }, each.name);
      button.addEventListener('click', () => {
        onRequest({ group: data.lineages.id, pick: each.pbdb });
      });
      return element('li', {}, button);
    }),
  );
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
    element('div', { class: 'why-actions' }, here, globe, more),
  );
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
