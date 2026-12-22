/** AR6 WGI Tables 12.3–12.9 and 12.11. Blank land cells indicate low
 * confidence. Table 12.10 has no corresponding open-ocean wind assessment. */
const stronger = ['WAF', 'WSAF', 'ESAF', 'SAM', 'NES'];
const weaker = ['WSB', 'ESB', 'RFE', 'EAS', 'ECA', 'TIB', 'SSA', 'NEU', 'GIC', 'RAR', 'NEN'];
const uncertain = [
  'SAH',
  'CAF',
  'NEAF',
  'SEAF',
  'MDG',
  'WCA',
  'SAS',
  'SEA',
  'ARP',
  'NAU',
  'CAU',
  'EAU',
  'SAU',
  'NZ',
  'SCA',
  'NWS',
  'NSA',
  'SWS',
  'SES',
  'WCE',
  'EEU',
  'NCA',
  'CNA',
  'ENA',
  'NWN',
  'CAR',
  'WAN',
  'EAN',
];
const low = 'Low confidence in the direction of change.';

function mean(id: string) {
  if (id === 'MED') return 'Weaker overall (high confidence). Winds may strengthen in the Aegean.';
  if (id === 'WNA') return 'Weaker (high confidence).';
  if (stronger.includes(id)) return 'Stronger (medium confidence).';
  if (weaker.includes(id)) return 'Weaker (medium confidence).';
  if (uncertain.includes(id)) return low;
  return null;
}

function severe(id: string) {
  if (id === 'MED') return 'Fewer but more intense storms (medium confidence).';
  if (['NEU', 'WCE', 'EEU'].includes(id)) return 'Increase (medium confidence).';
  if (['WNA', 'CNA', 'ENA', 'NEN', 'NWN'].includes(id)) {
    const confidence = ['NEN', 'NWN'].includes(id) ? 'low' : 'medium';
    return (
      'Conditions for severe thunderstorms increase. Extratropical cyclones decline (' +
      confidence +
      ' confidence).'
    );
  }
  return low;
}

export function regionalWinds(id: string): { typical: string; severe: string } | null {
  const typical = mean(id);
  return typical === null ? null : { typical, severe: severe(id) };
}
