/**
 * Whom the planetary boundaries' story credits (#434, #453): the report, the records its chart
 * draws, and what the globe shows as the chart plays, each with its licence. Kept apart from the
 * sheet, which only places it. Each work links to its DOI, its authors named in the link (#1626).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';

const CREDITS = [
  'From the [Planetary Health Check 2026 (Caesar, Sakschewski et al.)](planetaryHealthCheck2026) (PBScience, Potsdam Institute for Climate Impact Research), CC BY 4.0, and [Richardson et al. (2023)](richardson2023).',
  'Temperature: [EPICA Dome C (Jouzel et al. 2007)](jouzel2007) (CC BY 3.0), [Osman et al. (2021)](osman2021), [PAGES 2k (2019)](pages2k2019) (both from NOAA NCEI, accessed 12 November 2026; no licence stated, cited as NOAA asks) and [HadCRUT5](hadcrut5) (Met Office, Open Government Licence v3), as the report’s Figure 1 cites them.',
  'On the globe as the chart draws: land temperature from [Krapp et al. (2021)](krapp2021) (CC BY 4.0) and, from 1850, [Berkeley Earth (Rohde & Hausfather 2020)](berkeleyEarth) (CC BY-NC 4.0); ice sheets from [PaleoMIST 1.0 (Gowan et al. 2021)](paleomist) (CC BY 4.0) with [Batchelor et al. (2019)](batchelor)’s outlines (no licence stated) and today’s ice to the coast from [Natural Earth](naturalEarth) (public domain); sea level from [Bintanja & van de Wal (2008)](bintanja) (via NOAA, no licence stated), laid on NOAA’s [ETOPO1](etopo1) depths (public domain); sea ice from the [NSIDC Sea Ice Index](nsidcSeaIce) (free to use, cited) and the [PMIP4](pmip4Lgm) glacial runs (CC BY 4.0).',
  'Holocene comparison uses [Kaufman et al. (2020)](kaufman2020) (CC0 1.0), [Osman et al. (2021)](osman2021) and [Bova et al. (2021)](bova2021) (Figure 3 source data, no licence stated), accessed 12 November 2026.',
  'Natural drivers use [SOLARIS-HEPPA (Matthes et al. 2017)](matthes2017) (annual means shared under CC BY-SA 4.0), [Steinhilber et al. (2012)](steinhilber2012) (NOAA NCEI study 12894, no licence stated), [eVolv2k v4](evolv2k) and [HolVol v1.0](holvol) (both CC BY 4.0), accessed 12 November 2026.',
  'The drawings are this site’s own.',
].join(' ');

export function boundaryCredits(): HTMLElement {
  return element('p', { class: 'stage-legend' }, ...citedText(CREDITS));
}
