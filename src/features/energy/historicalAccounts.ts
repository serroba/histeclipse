import { SOCIETY } from '../../data/energyDownloads';
import { element } from '../../ui/dom';

// Dates are examples in the published records, not dates of sovereignty.
// The 61 BCE campaign is year −60 on the astronomical clock.
const examples = [
  { first: -60, last: -60, profile: 'Western Han', label: '61 BCE · Frontier grain plan' },
  {
    first: 31,
    last: 38,
    profile: 'Eastern Han',
    label: '31–38 CE · Water-powered bellows at Nanyang',
  },
  { first: 100, last: 100, profile: 'Rome', label: '100 CE · Regional fuel scenario' },
  { first: 113, last: 113, profile: 'Eastern Han', label: '113 CE · Ao granary' },
  { first: 138, last: 138, profile: 'Eastern Han', label: '138 CE · Military grain plan' },
  { first: 600, last: 850, profile: 'Tikal', label: '600–850 CE · Wood demand model' },
  {
    first: 1850,
    last: 1900,
    profile: 'Industrial Britain',
    label: '1850–1900 · UK coal snapshots',
  },
  { first: 1949, last: 2025, profile: 'United States', label: '1949–2025 · US energy accounts' },
];

export function historicalAccounts(): { root: HTMLElement; show(year: number): void } {
  const evidence = element('a', { target: '_blank', rel: 'noopener' });
  const limit = element('span');
  const compare = element('a', { target: '_blank', rel: 'noopener' }, 'Compare societies ↗');
  const root = element('div', { class: 'energy-source' }, evidence, limit, element('br'), compare);
  return {
    root,
    show(year: number) {
      const example = examples.find((row) => year >= row.first && year <= row.last);
      const profile = example?.profile.toLowerCase().replaceAll(' ', '-') ?? '';
      compare.href =
        './compare/?' +
        new URLSearchParams({
          view: year >= 1965 || year === 1800 ? 'world' : 'history',
          a: profile,
          year: String(year),
        }).toString();
      limit.textContent =
        year < 1800
          ? ' · Local records and models cannot establish a whole empire’s power use.'
          : ' · Separate coverage';
      evidence.textContent = example
        ? example.profile + ' · ' + example.label
        : 'Historical society profiles';
      evidence.setAttribute(
        'href',
        SOCIETY.accounts +
          '#profiles' +
          (example ? '/' + example.profile.toLowerCase().replaceAll(' ', '-') : ''),
      );
    },
  };
}
