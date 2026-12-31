import { seconds, type Point } from '../../data/societyRates';
import records from './taiwan.json';

export function annualEnergy(year: number): string {
  if (year >= 2005) return 'https://data.gov.tw/en/datasets/11158';
  return (
    'https://www.moeaea.gov.tw/ECW/populace/web_book/wHandWebReports_File.ashx?book_code=B_CH&chapter_code=B&report_code=' +
    String(year - 1981).padStart(2, '0') +
    '&type=pdf'
  );
}

// National supplement only. Never extend the UN country file or its totals.
export function taiwanSeries(): Point[] {
  return records.map(({ year, tj, residents }) => {
    const power = (tj * 1000) / seconds(year);
    return {
      year,
      power,
      person: (power * 1e9) / residents,
      population: null,
      flag: 'Taiwan Ministry of Economic Affairs. National data outside the UN series.',
      proxy:
        'Taiwan Ministry of Economic Affairs and UN WPP 2024 ' +
        (year === 2024 ? 'medium population projection.' : 'midyear population estimate.'),
      note:
        (year < 2005 ? '2021 balance tables. ' : '2026 sector release. ') +
        'The source changes in 2005. Five end-use sectors exclude non-energy use and energy industry own use. National heat values can differ from UN conventions. Excluded from UN totals.',
      breakBefore: year === 2005,
    };
  });
}
