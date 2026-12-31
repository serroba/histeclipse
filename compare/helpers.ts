import { stops } from '../src/data/societyPlaces';
import { element as el } from '../src/ui/dom';
export const params = new URLSearchParams(location.search);
import { parseTable } from '../src/data/energyTables';
export { fmt, num } from '../src/data/energyTables';
export const link = (href: string, title: string): HTMLAnchorElement => el('a', { href }, title);
export const p = (...items: (string | Node)[]): HTMLParagraphElement => el('p', {}, ...items);
export const field = (title: string, input: HTMLElement): HTMLLabelElement =>
  el('label', {}, el('span', {}, title), input);
export function select(
  choices: [string, string][],
  input: string | null,
  defaultValue: string,
): HTMLSelectElement {
  const list = el('select', {}, ...choices.map(([value, label]) => el('option', { value }, label)));
  list.value = input !== null && choices.some(([v]) => input === v) ? input : defaultValue;
  return list;
}
export function save(values: Record<string, string>): void {
  history.replaceState(null, '', '?' + new URLSearchParams(values).toString());
}
export async function read(path: string): Promise<Response> {
  const response = await fetch('../' + path);
  if (!response.ok) throw new Error(path);
  return response;
}
// Only used for the pinned, unquoted numeric exports.
export async function table(file: string): Promise<{ headers: string[]; rows: string[][] }> {
  const response = await read('downloads/' + file + '.csv');
  return parseTable(await response.text(), file);
}
export function mapLink(
  year: number,
  code?: string,
  peer?: string,
  metric = 'person',
  basis = 'all',
): URL {
  const stamp = (year < 0 ? '-' : '') + String(Math.abs(year)).padStart(4, '0');
  const world = code === 'WORLD';
  const old = code === 'EW' || code === 'SE';
  const reference: Record<string, number> = {
    'industrial-britain': 1900,
    'united-states': 1949,
    sweden: 1970,
  };
  const modern = code !== undefined && /^[A-Z]{3}$/.test(code);
  const target = world
    ? 2025
    : old
      ? year > 1914
        ? 1915
        : 1850
      : modern
        ? 2024
        : (reference[code ?? ''] ?? year);
  const stop = stops.find((s) => s.year === target);
  const map = world || modern ? 'energy' : 'empires,energy';
  const accounts = (code === 'united-states' || code === 'sweden') && year >= 1949;
  const view = world ? 'planet' : accounts ? 'accounts' : 'societies';
  const url = new URL('../', location.href);
  const query = url.searchParams;
  query.set('layers', map);
  query.set('energyView', view);
  query.set('t', stamp + '-06-01T12:00Z');
  query.set('energyBy', metric);
  if (stop)
    query.set('cam', [stop.point.latitude, stop.point.longitude, stop.distance ?? 2.1].join(','));
  if (old) {
    query.set('yw', '1800,1969');
    query.set('energyBasis', basis);
  } else if (accounts) query.set('yw', '1949,2025');
  else if (world) query.set('yw', '1965,2025');
  else if (modern) {
    query.set('yw', '1990,2024');
    query.set('energyArea', code);
    if (peer !== undefined) query.set('energyPeer', peer);
  }
  return url;
}

export function globeYear(url: URL): void {
  const anchor = document.querySelector<HTMLAnchorElement>('#globe');
  if (anchor) anchor.search = url.search;
}
