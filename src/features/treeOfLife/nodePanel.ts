import { ancestry, isGenus, isWithin, type Lineage, type Lineages } from '../../data/lineages';
import { loadPictures, pictureFor, type Pictures } from '../../data/pictures';
import { withDating } from '../../ui/datingSteps';
import { element } from '../../ui/dom';
import { bookIcon } from '../../ui/icons';
import { cardLinks, cardPicture } from '../../ui/markerCard';
import type { FossilDetails, PartContext } from '../part';
import { capital, rankWord } from './lineagesWords';
import './nodePanel.css';

export type EvidenceSources = Pick<PartContext, 'base' | 'fetchJson' | 'fossilEvidence'>;
interface Moment {
  readonly lineages: Lineages;
  readonly picked: number;
  readonly site?: number | undefined;
  readonly at: number;
}
interface RecordAt {
  tree: Lineages;
  node: Lineage;
  at: number;
  bin: number;
  site: number | undefined;
}

const number = (n: number) => n.toLocaleString('en');
const age = (n: number) => (n === 0 ? '0 Ma interval' : number(n) + ' Ma');
function fact(name: string, value: string) {
  return element('div', {}, element('dt', {}, name), element('dd', {}, value));
}

function record({ tree, node }: RecordAt, art: HTMLElement) {
  const genus = isGenus(node);
  const stats = element(
    'dl',
    { class: 'node-stats' },
    fact('First record', age(node.first)),
    fact('Last record', age(node.last)),
  );
  if (!genus) {
    const members = tree.nodes.filter((n) => isGenus(n) && isWithin(tree, n.index, node.index));
    stats.append(fact('Genera', number(members.length)));
    return element(
      'div',
      {},
      stats,
      art,
      element(
        'p',
        {},
        'This branch starts at its oldest recorded member. Its actual divergence may have been earlier.',
      ),
    );
  }
  stats.append(fact('Species', number(node.species)));
  return element('div', {}, stats, art);
}

function interval({ tree, node, bin }: RecordAt) {
  const sites = node.track.filter((p) => p.ma === bin);
  const finds = sites.reduce((sum, s) => sum + s.finds, 0);
  const heading = element(
    'p',
    { class: 'node-interval' },
    sites.length
      ? number(finds) +
          (finds === 1 ? ' find' : ' finds') +
          ' · ' +
          number(sites.length) +
          (sites.length === 1 ? ' site' : ' sites')
      : 'No mapped finds in this interval',
  );
  const result = element(
    'div',
    {},
    heading,
    element(
      'p',
      { class: 'node-muted' },
      number(tree.stepMa) + ' Myr interval centred on ' + number(bin) + ' Ma',
    ),
  );
  if (sites.length) {
    const list = element(
      'details',
      { class: 'node-sites' },
      element('summary', {}, 'Reconstructed locations'),
    );
    for (const p of sites)
      list.append(
        element(
          'p',
          {},
          p.latitude.toFixed(2) +
            '°, ' +
            p.longitude.toFixed(2) +
            '° · ' +
            number(p.finds) +
            (p.finds === 1 ? ' find' : ' finds'),
        ),
      );
    result.append(list);
  }
  return result;
}

function dating(selection: RecordAt, context: EvidenceSources) {
  const { tree, node } = selection;
  const show = context.fossilEvidence?.show;
  const step = withDating(
    { title: node.name, links: [], facts: [] },
    {
      each: [['biostratigraphy']],
      of: () =>
        isGenus(node)
          ? 'The ages come from the rock layers containing the finds.'
          : 'The ages of the recorded members come from their rock layers.',
      paper: { label: 'Paleobiology Database', href: tree.source },
      now: () => selection.at * 1e6,
    },
    (card) => {
      // The method's return step closes its dialog. The original panel is still here.
      if (card.title !== node.name) show?.(card);
    },
  ).related?.[0];
  if (!show || !step) return [];
  const button = element('button', { class: 'node-dating', type: 'button' }, step.label);
  button.addEventListener('click', step.run);
  return [button, element('p', { class: 'node-muted' }, step.explain)];
}

function sourcesFor({ tree, node }: RecordAt) {
  const url = 'https://paleobiodb.org/classic/basicTaxonInfo?taxon_no=' + String(node.pbdb);
  const family = ancestry(tree, node.index)
    .slice(0, -1)
    .map((n) => n.name)
    .join(' › ');
  return element(
    'footer',
    {},
    ...(family ? [element('p', { class: 'node-ancestry' }, family)] : []),
    ...cardLinks([{ label: node.name + ' in the Paleobiology Database', href: url }]),
    element('p', { class: 'node-muted' }, tree.credit + ' · Accessed ' + tree.accessed),
  );
}

// Reuse the globe card's photograph and the Life files. Their catalogues can
// point to the same Commons page. Render each source only once.
function illustrate(
  host: HTMLElement,
  life: HTMLElement | null,
  pictures: Pictures | null,
  node: Lineage,
) {
  const { image, links } = pictureFor(pictures, node.name, node.name);
  const seen = new Set(Array.from(life?.querySelectorAll('a') ?? [], (link) => link.href));
  if (life) {
    const lead = life.querySelector('.life-lead, .life-reference');
    if (lead) host.append(lead);
  }
  if (image && !seen.has(image.page)) host.append(...cardPicture(image));
  host.append(...cardLinks(links.filter((link) => !seen.has(link.href))));
}

function reader(context: EvidenceSources, body: HTMLElement) {
  let images: Promise<Pictures | null> | undefined;
  return (selection: RecordAt) => {
    const { tree, node } = selection;
    const art = element('div', { class: 'node-art' });
    const finds = element('div');
    let details: FossilDetails | null = null;
    const more = element('div', { class: 'node-more' });
    function refresh() {
      if (isGenus(node)) finds.replaceChildren(interval(selection));
      details?.update(selection.bin, selection.site);
    }
    refresh();
    body.replaceChildren(
      record(selection, art),
      finds,
      ...dating(selection, context),
      more,
      sourcesFor(selection),
    );
    body.scrollTop = 0;
    images ??= loadPictures(context.base + 'data/fossil-pictures.json', context.fetchJson).catch(
      () => {
        images = undefined;
        return null;
      },
    );
    const life = context.fossilEvidence?.life(tree, node).catch(() => null) ?? null;
    void Promise.all([life, images]).then(([result, pictures]) => {
      if (!body.contains(art)) return;
      details = result;
      illustrate(art, details?.root ?? null, pictures, node);
      if (details) {
        details.update(selection.bin, selection.site);
        more.append(details.root);
      }
    });
    return refresh;
  };
}

function shell() {
  const open = element(
    'button',
    {
      type: 'button',
      class: 'node-open',
      'aria-label': 'View fossil evidence',
      title: 'View fossil evidence',
      'aria-expanded': 'false',
    },
    bookIcon(16),
    element('span', {}, 'Evidence'),
  );
  const title = element('h3');
  const rank = element('small');
  const close = element('button', { type: 'button', 'aria-label': 'Close fossil evidence' }, '×');
  const body = element('div', { class: 'node-body', tabindex: '0' });
  const root = element(
    'aside',
    { class: 'node-evidence', 'aria-label': 'Fossil evidence', hidden: '' },
    element('header', {}, element('div', {}, rank, title), close),
    body,
  );
  return { root, body, open, title, rank, close };
}

/** Only an explicit selection opens this reader. Hovering and animating the
 * camera must not fetch assets, change focus or reset the reading position. */
export function nodePanel(
  context: EvidenceSources | undefined,
  current: () => Moment | null,
  select: (index: number, ma?: number) => void,
): {
  open: HTMLButtonElement;
  root: HTMLElement;
  dismiss: () => boolean;
  pick: (index: number, ma?: number) => void;
  sync: (moment: Moment) => void;
} {
  const { root, body, open, title, rank, close } = shell();
  const read = context ? reader(context, body) : undefined;
  let active: RecordAt | undefined;
  let refresh: (() => void) | undefined;
  function dismiss(): boolean {
    if (!active) return false;
    if (root.contains(document.activeElement)) open.focus({ preventScroll: true });
    active = undefined;
    refresh = undefined;
    root.hidden = true;
    body.replaceChildren();
    open.setAttribute('aria-expanded', 'false');
    return true;
  }
  function show(tree: Lineages, index: number, at: number, site?: number) {
    const node = tree.nodes[Math.max(0, index)];
    if (!node || !read) return;
    const bin = Math.round(at / tree.stepMa) * tree.stepMa;
    if (active?.node === node) {
      active.at = at;
      if (active.bin !== bin || active.site !== site) {
        active.bin = bin;
        active.site = site;
        refresh?.();
      }
      return;
    }
    active = { tree, node, at, bin, site };
    title.textContent = node.name;
    rank.textContent = capital(rankWord(node.rank)) + ' · ' + tree.name;
    root.hidden = false;
    open.setAttribute('aria-expanded', 'true');
    refresh = read(active);
  }
  close.addEventListener('click', dismiss);
  open.addEventListener('click', () => {
    const now = current();
    if (!now || dismiss()) return;
    show(now.lineages, now.picked, now.at, now.site);
    close.focus({ preventScroll: true });
  });
  return {
    open,
    root,
    dismiss,
    pick(index, ma) {
      const now = current();
      select(index, ma);
      if (now) show(now.lineages, index, ma ?? now.at);
    },
    sync(now) {
      if (!active) return;
      if (active.tree !== now.lineages) dismiss();
      else show(now.lineages, now.picked, now.at, now.site);
    },
  };
}
