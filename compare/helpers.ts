import { element as el } from '../src/ui/dom';
export const params = new URLSearchParams(location.search);
export const fmt = (n: number, digits = 0): string =>
  n.toLocaleString('en', { maximumFractionDigits: digits });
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
  const rows = (await response.text())
    .trim()
    .split(/\r?\n/)
    .map((r) => r.split(','));
  const headers = rows.shift();
  if (!headers || rows.some((r) => r.length !== headers.length || r.some((s) => s.includes('"'))))
    throw new Error(file);
  return { headers, rows };
}
export function num(fields: string[], i: number): number {
  const value = fields[i];
  if ((value?.trim() ?? '') === '' || !Number.isFinite(Number(value)))
    throw new Error('Missing quantity');
  return Number(value);
}
export function mapLink(year: number, code?: string): string {
  const stamp = (year < 0 ? '-' : '') + String(Math.abs(year)).padStart(year < 0 ? 6 : 4, '0');
  return (
    '../?layers=empires,energy&t=' +
    stamp +
    '-06-01T12:00Z&' +
    (code !== undefined ? 'energyArea=' + code : 'energyView=world')
  );
}
