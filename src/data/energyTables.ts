export const fmt = (n: number, digits = 0): string =>
  n.toLocaleString('en', { maximumFractionDigits: digits });
export function parseTable(text: string, file: string): { headers: string[]; rows: string[][] } {
  const rows = text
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
