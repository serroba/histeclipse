/**
 * IPCC AR6 WGI Chapter 12, Tables 12.3–12.9 and 12.11.
 * The columns assess changes by mid-century under intermediate or higher
 * forcing. Keep subregion qualifications separate from whole-region findings.
 */
const fire = {
  high: [
    'MED',
    'WSAF',
    'ESAF',
    'NAU',
    'CAU',
    'EAU',
    'SAU',
    'NSA',
    'SAM',
    'NES',
    'SWS',
    'NCA',
    'WNA',
  ],
  medium: [
    'WCA',
    'WSB',
    'ESB',
    'RFE',
    'EAS',
    'ECA',
    'SAS',
    'NZ',
    'SCA',
    'SSA',
    'WCE',
    'EEU',
    'CNA',
    'ENA',
    'NEN',
    'NWN',
    'GIC',
    'RAR',
  ],
};
const agricultural = {
  high: ['MED', 'WSAF', 'SAM', 'SSA'],
  medium: [
    'ESAF',
    'MDG',
    'EAU',
    'SAU',
    'SCA',
    'NSA',
    'NES',
    'SWS',
    'WCE',
    'NCA',
    'WNA',
    'CNA',
    'CAR',
  ],
};
const hydrological = { high: ['MED'], medium: ['WSAF', 'ESAF', 'SAU', 'WCE', 'WNA'] };
const lowAcrossAll = [
  'SAH',
  'WAF',
  'CAF',
  'NEAF',
  'SEAF',
  'ARP',
  'TIB',
  'SEA',
  'NWS',
  'SES',
  'NEU',
];

function finding(id: string, metric: typeof fire) {
  if (metric.high.includes(id)) return 'increase (high confidence)';
  if (metric.medium.includes(id)) return 'increase (medium confidence)';
  if (
    lowAcrossAll.includes(id) ||
    fire.high.includes(id) ||
    fire.medium.includes(id) ||
    agricultural.medium.includes(id)
  )
    return 'low confidence in direction';
  return 'assessment unavailable';
}

export function droughtConfidence(id: string): string {
  return (
    'Agricultural and ecological drought · ' +
    finding(id, agricultural) +
    '. Hydrological drought · ' +
    finding(id, hydrological) +
    (id === 'WNA' ? '. Confidence is higher in the south and falls toward the north.' : '.')
  );
}
export function fireConfidence(id: string): string {
  const note =
    id === 'NEU'
      ? ' Its Arctic portion has medium confidence in an increase.'
      : id === 'NWN'
        ? ' Direction is less certain in the Arctic portion.'
        : '';
  return 'Fire weather · ' + finding(id, fire) + '.' + note;
}
