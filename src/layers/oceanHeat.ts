import { layer } from './layer';

/** Where the ocean gained heat since 1960, IAP's trend maps (#589). */
export const oceanHeat = layer({
  id: 'oceanHeat',
  label: 'Ocean heat',
  summary: 'Where the ocean has gained heat since 1960.',
  about:
    'Where the ocean has gained heat since 1960, or in the Argo years since 2005, in W/m² (IAP v4.2): heat content, on its own scale, faded where the trend is not significant.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Trends over 1960–2025 (0–700 m, 0–2000 m) and 2005–2025 (0–2000 m), shown in the years.',
  // The Sun's heat going down into the sea.
  icon: [
    'M12 3a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z M6.5 5.5h1.5M16 5.5h1.5 M12 9.5v3',
    'M10.5 11l1.5 1.5 1.5-1.5 M3 16c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
    'M3 20.5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
  ],
  why: 'oceanHeat',
});
