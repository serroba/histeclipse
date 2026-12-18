/** Share the Life card's illustrations, specimen sources and dated readings
 * with a taxon in the fossil tree. No pictures are fetched on hover. */
import { loadLife, type LifeData, type LifeNode, type LifeSite } from '../../data/lifeStories';
import type { Lineage, Lineages } from '../../data/lineages';
import { citedText } from '../../ui/citedText';
import { openAustralianMuseums } from '../../ui/australianMuseums';
import { element } from '../../ui/dom';
import type { Fetch } from '../../util/fetchJson';
import type { FossilDetails } from '../part';
import { kindFacts, lineage, siteFacts } from './card';
import { collectionPreview } from './collectionPreview';
import { button } from './panelParts';
import { fossilsBeside } from './datedParts';
import {
  DATED_GROUPS,
  holds,
  loadLifeDated,
  readingsOf,
  said,
  type DatedRange,
  type LifeDated,
} from './lifeDated';
import { loadLifeMuseums } from '../../data/lifeMuseums';
import { loadLifePictures, silhouetteCredit, type LifePictures } from './lifePictures';
import { museumPhotos } from '../../ui/museumParts';
import { kinSilhouette, leadPicture, silhouetteLink } from './pictures';

type Evidence = (lines: Lineages, node: Lineage) => Promise<FossilDetails | null>;

// Cache data, never DOM. A failed source can be retried at the next selection
// and cannot suppress a photograph or a citation from a different source.
function files<T>(fetchJson: Fetch, load: (url: string, fetchJson: Fetch) => Promise<T>) {
  const cache = new Map<string, Promise<T | null>>();
  return (url: string) => {
    const entry = cache.get(url);
    if (entry) return entry;
    const pending = load(url, fetchJson).catch(() => {
      cache.delete(url);
      return null;
    });
    cache.set(url, pending);
    return pending;
  };
}

function match(data: LifeData | null, node: Lineage) {
  return data?.nodes.find(
    (n) => n.pbdb === node.pbdb && n.name === node.name && n.rank === node.rank,
  );
}

// Groups have no site. The catalogues sometimes differ even for a genus,
// so do not infer a locality from just its name or a nearby time.
function mappedSite(
  lines: Lineages,
  node: Lineage,
  at: number,
  data: LifeData,
  subject: LifeNode,
  index?: number,
) {
  if (lines.stepMa !== data.stepMa) return undefined;
  const bin = Math.round(at / lines.stepMa) * lines.stepMa;
  const requested = index === undefined ? null : node.track[index];
  const point = requested?.ma === bin ? requested : node.track.find((p) => p.ma === bin);
  if (!point) return undefined;
  return subject.sites.find(
    (s) =>
      s.ma === point.ma &&
      s.latitude === point.latitude &&
      s.longitude === point.longitude &&
      s.finds === point.finds,
  );
}

function siteNote(site: LifeSite, data: LifeData) {
  const where = data.regions[site.region];
  const note = element(
    'section',
    {},
    element('h4', {}, where === undefined ? 'This site' : `This site · ${where} today`),
    siteFacts(site, data),
  );
  if (site.celsius !== null) {
    note.append(
      element(
        'p',
        { class: 'life-note' },
        ...citedText('Climate from [Scotese 2022](doi:10.5281/zenodo.5718392), CC BY 4.0.'),
      ),
    );
  }
  return note;
}

function identity(data: LifeData, node: LifeNode) {
  const traits = [node.common, lineage(data, node)];
  if (node.sites.length) traits.push(node.living ? 'living today' : 'extinct');
  const text = traits.filter(Boolean).join(' · ');
  return text ? element('p', {}, text) : null;
}

function shape(pictures: LifePictures | null, data: LifeData, node: LifeNode) {
  const kin = kinSilhouette(pictures, data.nodes, node);
  if (!kin) return null;
  return element(
    'p',
    { class: 'life-note life-node-shape' },
    silhouetteLink(kin.silhouette, 48),
    element(
      'span',
      {},
      kin.own ? 'Silhouette of ' : `Group silhouette (${kin.name}) · `,
      silhouetteCredit(kin.silhouette),
      ' · PhyloPic',
    ),
  );
}

function range(title: string, [ma, from, to]: DatedRange) {
  return element('li', {}, `${title} about ${said(ma)} Ma (${said(from)}–${said(to)} Ma)`);
}

function dates(dated: LifeDated | null, data: LifeData, node: LifeNode) {
  if (!dated) return null;
  const readings = readingsOf(dated, data, node);
  if (!readings.length) return null;
  const details = element(
    'details',
    { class: 'life-node-dates' },
    element('summary', {}, 'When DNA dates it'),
    element(
      'p',
      { class: 'life-note' },
      'DNA gives a separate estimate of when lineages split. Each range covers 95% of the study’s estimates.',
    ),
  );
  for (const { name, how, stem, crown, sister } of readings) {
    const list = element('ul');
    if (stem) {
      const group = sister !== null && holds(data, sister, node);
      const relatives = group
        ? `the rest of ${sister.name}`
        : (sister?.name ?? 'its nearest relatives');
      list.append(range(`Split from ${relatives}`, stem));
    }
    if (crown) list.append(range('First branching within the group', crown));
    details.append(
      element('h4', {}, ...citedText(name)),
      element('p', { class: 'life-note' }, ...citedText(how)),
      list,
    );
    const oldest = node.sites[0]?.ma;
    if (stem && oldest !== undefined)
      details.append(element('p', { class: 'life-note' }, fossilsBeside(oldest, stem)));
  }
  return details;
}

export function createLifeEvidence(base: string, fetchJson: Fetch): Evidence {
  const folder = `${base}data/life-stories/`;
  const group = files(fetchJson, loadLife);
  const pictures = files(fetchJson, loadLifePictures);
  const museums = files(fetchJson, loadLifeMuseums);
  const dated = files(fetchJson, loadLifeDated);
  const preview = collectionPreview({ base, fetchJson });
  return async (lines, node) => {
    let data = await group(`${folder}${lines.id}.json`);
    let subject = match(data, node);
    // The tree keeps some early birds with dinosaurs. Life files them with birds.
    if (lines.id === 'dinosaurs' && !subject) {
      data = await group(`${folder}birds.json`);
      subject = match(data, node);
    }
    if (!data || !subject) return null;
    const [art, specimens, dating] = await Promise.all([
      pictures(`${folder}pictures.json`),
      subject.sites.length ? museums(`${folder}museums.json`) : null,
      DATED_GROUPS.includes(data.id) ? dated(`${folder}dated-${data.id}.json`) : null,
    ]);
    const location = element('div');
    const gallery = element('div');
    let region: string | undefined;
    const parts = [
      leadPicture(art, subject.name),
      identity(data, subject),
      shape(art, data, subject),
      location,
      subject.sites.length
        ? element(
            'details',
            {},
            element('summary', {}, 'All of ' + subject.name + '’s finds'),
            kindFacts(subject, data),
            element(
              'p',
              { class: 'life-note' },
              'Each site groups finds within 500 km in a five-million-year interval.',
            ),
          )
        : null,
      gallery,
      subject.sites.length ? preview(node.name) : null,
      subject.sites.length
        ? button('life-other', 'Search fossil collections for ' + node.name, () => {
            openAustralianMuseums({ base, fetchJson }, node.name);
          })
        : null,
      dates(dating, data, subject),
    ].filter((part) => part !== null);
    return {
      root: element('div', { class: 'life-node-evidence' }, ...parts),
      update(at, index) {
        const site = mappedSite(lines, node, at, data, subject, index);
        location.replaceChildren(...(site ? [siteNote(site, data)] : []));
        const next = site ? data.regions[site.region] : undefined;
        if (region === next && gallery.hasChildNodes()) return;
        region = next;
        const photos = museumPhotos(specimens, subject.name, region);
        if (photos) gallery.replaceChildren(photos);
      },
    };
  };
}
