/** Compare gross generation and trade with reported uses. Keep unexplained differences visible. */
import { element } from '../../ui/dom';
import type { BalanceFile } from './detail';
import { sankey } from './flows';

function account(file: BalanceFile, i: number) {
  const at = (key: string) => file.series[key]?.tj[i] ?? null;
  const gross = at('grossElectricity');
  const imported = at('electricityImports');
  const exported = at('electricityExports');
  const own = at('electricityOwnUse');
  const losses = at('electricityLosses');
  const final = at('electricity');
  if (
    gross === null ||
    imported === null ||
    exported === null ||
    own === null ||
    losses === null ||
    final === null
  )
    return null;
  if (Math.min(gross, imported, -exported, -own, -losses, final) < 0) return null;
  const left = [
    { label: 'Gross', tj: gross, colour: '#81d9ef' },
    { label: 'Imports', tj: imported, colour: '#beabfa' },
  ];
  const right = [
    { label: 'Delivered', tj: final, colour: '#66c9ac' },
    { label: 'Exports', tj: -exported, colour: '#ebb855' },
    { label: 'Own use', tj: -own, colour: '#809ce0' },
    { label: 'Losses', tj: -losses, colour: '#f9ad6e' },
  ];
  const supply = gross + imported;
  const uses = final - exported - own - losses;
  // Six terms, each rounded to the nearest 0.001 TJ. Compare in thousandths.
  const difference = Math.round((supply - uses) * 1000);
  const gap = Math.abs(difference) > 3 ? difference / 1000 : 0;
  if (gap !== 0) {
    const side = gap > 0 ? right : left;
    const label = adjustment(file, i, gap) !== null ? 'Net change' : 'Gap';
    side.push({ label, tj: Math.abs(gap), colour: '#828da3' });
  }
  return { left, right, gap, total: Math.max(supply, uses) };
}

const format = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });

// A reported difference is subtracted from supply. Never label it a loss or inflate the
// gross generation figure by adding plant outputs again. Missing heat inputs stay missing.
function adjustment(file: BalanceFile, i: number, gap: number): string | null {
  const difference = file.series['electricityStatisticalDifference']?.tj[i];
  if (typeof difference !== 'number') return null;
  const heat = file.series['electricityToHeat']?.tj[i];
  // Allow half a thousandth of a TJ for each of the eight published terms.
  if (Math.abs(Math.round((gap - difference + (heat ?? 0)) * 1000)) > 4) return null;
  const plant =
    typeof heat === 'number'
      ? 'Heat plants used ' + format.format(-heat) + ' TJ of electricity.'
      : 'No separate electricity input is reported for heat plants.';
  const effect = difference < 0 ? 'adds ' : 'subtracts ';
  return (
    plant +
    ' The statistical adjustment ' +
    effect +
    format.format(Math.abs(difference)) +
    ' TJ. The grey ribbon shows the net change. The figures agree within rounding.'
  );
}

/** The electricity supply table directly below the diagram gives all six values. */
export function gridView(file: BalanceFile, year: number): HTMLElement {
  const row = account(file, year - file.first);
  if (!row)
    return element(
      'div',
      {},
      'The grid diagram needs generation, both trade figures, own use, losses and deliveries with matching signs. Available figures are below.',
    );
  if (!row.total) return element('div', {}, 'All six grid figures are zero.');
  const peak = Math.max(
    ...(file.series['electricity']?.tj ?? []).map((_, i) => account(file, i)?.total ?? 0),
  );
  const { left, right, gap, total } = row;
  const note =
    gap === 0
      ? 'Supply and uses agree within rounding.'
      : (gap > 0 ? 'Supply exceeds listed uses by ' : 'Listed uses exceed supply by ') +
        format.format(Math.abs(gap)) +
        ' TJ. ' +
        (adjustment(file, year - file.first, gap) ??
          'The grey gap can include other transformations and differences between sources. These figures alone cannot explain it.');
  return element(
    'div',
    {},
    sankey(left, right, total, peak, 'Electricity'),
    element('div', {}, note),
    element(
      'div',
      {},
      'Widths share one scale across years here. Gross generation and imports enter the grid. Net generation and plant balances are shown separately below.',
    ),
  );
}
