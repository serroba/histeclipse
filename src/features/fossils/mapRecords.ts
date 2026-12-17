import type { FossilsAt } from '../../data/fossils';
import type { FossilFinds } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { RecordPin } from '../../atlas/world';
import type { Capabilities } from '../feature';
import type { FindsShown } from './finds';

export function lineageRecords(
  marked: FindsShown,
  finds: FossilFinds | null,
  show: (card: MarkerCardContent) => void,
  unfold?: Capabilities['cards']['unfold'],
): RecordPin[] {
  if (!marked.finds || !finds) return [];
  const name = marked.name ?? finds.group;
  return marked.finds.sites.map((point) => {
    const place = point.latitude.toFixed(2) + '°, ' + point.longitude.toFixed(2) + '°';
    const count = String(point.finds) + (point.finds === 1 ? ' find' : ' finds');
    return {
      id: ['lineage', finds.pbdb, point.ma, point.latitude, point.longitude].join(':'),
      name,
      point,
      lineage: true,
      detail: count + ' · ' + String(point.ma) + ' Ma · ' + place + ' reconstructed',
      inspect() {
        show({
          title: name,
          ...(unfold && marked.genus === true
            ? {
                action: {
                  label: 'Enter the tree through ' + name,
                  run: () => {
                    unfold(finds.group, name, point);
                  },
                },
              }
            : {}),
          fossilAge: String(point.ma) + ' Ma · interval centre',
          facts: [
            ['Fossil record', count],
            ['Five-million-year interval centred on', String(point.ma) + ' Ma'],
            ['Reconstructed latitude and longitude', place],
          ],
          links: [
            {
              label: 'Paleobiology Database',
              href: 'https://paleobiodb.org/classic/basicTaxonInfo?taxon_no=' + String(finds.pbdb),
            },
          ],
        });
      },
    };
  });
}

export function cellRecords(cells: FossilsAt['cells'], pick: (id: string) => void): RecordPin[] {
  return cells.map((point) => {
    const id = [point.group, point.latitude, point.longitude].join(':');
    return {
      id,
      name: point.genera[0]?.[0] ?? point.group,
      point,
      detail:
        point.group +
        ' · ' +
        String(point.count) +
        ' records · ' +
        String(point.latitude) +
        '°, ' +
        String(point.longitude) +
        '° reconstructed',
      inspect() {
        pick(id);
      },
    };
  });
}
