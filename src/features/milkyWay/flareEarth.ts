import { kaBeforePresent } from '../../data/iceSheets';
import { loadSeaLevel, seaLevelAt, type SeaLevelSeries } from '../../data/seaLevel';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { FeatureCore } from '../feature';
import { svg } from './galaxyPanel';
import { earthYear, START, type FlareMoment } from './flareTime';

function seaHistory({ base, fetchJson }: FeatureCore) {
  const track = svg('svg', { viewBox: '0 0 284 58', 'aria-hidden': 'true' });
  const level = element('span', {}, 'Loading sea level…');
  const root = element('div', { class: 'flare-sea' }, level, track);
  const cursor = svg('circle', { r: '4.5', fill: '#ffcf86' });
  let series: SeaLevelSeries | undefined;
  let year = START;
  const x = (ka: number) => String(6 + 272 * (1 - ka / kaBeforePresent(START)));
  const y = (metres: number) => String(6 - 0.35 * metres);
  function show(at: number) {
    year = at;
    root.hidden = year > 1950;
    if (!series || root.hidden) return;
    const ka = kaBeforePresent(year);
    const value = seaLevelAt(series, ka);
    if (!value) return;
    cursor.setAttribute('cx', x(ka));
    cursor.setAttribute('cy', y(value.level));
    level.textContent = `Sea level ≈ ${String(Math.round(-value.level))} m below today`;
  }
  void loadSeaLevel(base + 'data/sealevel/index.json', fetchJson)
    .then((data) => {
      series = data.series.find((s) => s.id === 'bintanja-2008');
      if (!series) throw new Error('No ice-age series');
      const { ages, level: heights } = series;
      const points = ages.flatMap((age, i) =>
        age > kaBeforePresent(START) ? [] : [x(age) + ',' + y(heights[i] ?? 0)],
      );
      track.append(
        svg('path', { d: 'M6 6H278', stroke: '#7f9ebc', 'stroke-dasharray': '3 5' }),
        svg('polyline', {
          points: points.join(' '),
          stroke: '#85e8ff',
          'stroke-width': '2',
          fill: 'none',
        }),
        cursor,
      );
      show(year);
    })
    .catch(() => {
      level.textContent = 'Sea level unavailable';
      track.remove();
    });
  return { root, show };
}

export function earthPanel(context: FeatureCore): {
  panel: HTMLElement;
  show(m: FlareMoment): void;
} {
  const scale = element('span', { class: 'flare-scale' });
  const when = element('strong');
  const distance = element('span', { class: 'flare-distance' });
  const title = element('h3');
  const more = element('button', { type: 'button', class: 'flare-more', 'aria-expanded': 'false' });
  more.onclick = () => {
    more.setAttribute('aria-expanded', String(more.getAttribute('aria-expanded') !== 'true'));
  };
  const story = element('p');
  const sea = seaHistory(context);
  const panel = element(
    'section',
    { class: 'flare-earth' },
    scale,
    when,
    distance,
    element('div', { 'aria-live': 'polite', 'aria-atomic': 'true' }, title, more, story),
    sea.root,
  );
  let current: FlareMoment['stop'] | undefined;
  return {
    panel,
    show(m: FlareMoment) {
      scale.textContent =
        m.tick < 0
          ? 'Star enlarged · Earth around ' + earthYear(m.year)
          : m.local
            ? 'Earth–Moon flight · seconds from direct pulse'
            : 'On Earth · estimated timeline';
      when.textContent = m.when;
      distance.textContent = m.readout;
      sea.show(m.year);
      if (current === m.stop) return;
      current = m.stop;
      title.textContent = more.textContent = m.stop.title;
      const date =
        m.local || m.tick < 0 || m.year === m.stop.year ? '' : earthYear(m.stop.year) + ' · ';
      story.textContent = date + m.stop.story;
    },
  };
}

/** What the journey rests on, read in the journey's own panel, in place of the moment's story. */
export function flareSources(): HTMLElement {
  return element(
    'section',
    { class: 'flare-sources', 'aria-label': 'Flare evidence', tabindex: '-1', hidden: '' },
    element('h3', {}, 'What is SGR 1806−20?'),
    citedParagraph(
      'A magnetar: a neutron star with an intense magnetic field ([McGill Online Magnetar Catalog](mcgillMagnetars)). The star and its field are greatly enlarged here. Drag to orbit it.',
    ),
    element('h3', {}, 'When did it flash?'),
    citedParagraph(
      'We know when the pulse arrived. [Bibby et al. 2008](bibby2008) put the star cluster at 8.7 kiloparsecs, about 28,400 light-years away. Their range of 7.2 to 10.5 kiloparsecs allows roughly 23,500 to 34,200 years of travel. The departure and every pairing with Earth history use the central estimate.',
    ),
    citedParagraph(
      'We place SGR 1806−20 along the direction in [the same catalogue](mcgillMagnetars), at Galactic longitude 10.00° and latitude −0.24°. We enlarge the star and its field at that location. The wave expands through a stationary model of the Milky Way, based on [Reid et al. 2019](reid2019). The flash advances one light-year per year. Playback changes speed between stops so there is time to read.',
    ),
    element('h3', {}, 'What could have powered the flash?'),
    citedParagraph(
      'The opening shows one possibility proposed by [Palmer et al. 2005](palmer2005). A sudden rearrangement of the magnetic field may have released stored energy. The loops illustrate a twisted dipole relaxing. We have no close-up images of the event. The surface, colours and viewpoint are artistic choices. The model stretches the initial 0.2-second pulse and magnifies the star so you can orbit it in the Galaxy.',
    ),
    element('h3', {}, 'Meanwhile on Earth'),
    citedParagraph(
      'The curve runs from departure to 1950. It interpolates [Bintanja & van de Wal 2008](bintanja), one reconstruction of global sea level. The dashed line marks today’s level.',
    ),
    citedParagraph(
      '[Chauvet Cave](chauvetUnesco) · [Ice sheets](pmip4Lgm) · [Bering Strait](jakobsson2017) · [Yukon DNA](murchie2021) · [Stonehenge](stonehengeTimeline) · [Lead in Greenland ice](mcconnell2018) · [Apollo 11](nssdcaChronology)',
    ),
    element('h3', {}, 'What the instruments recorded'),
    citedParagraph(
      'On 27 December 2004, [INTEGRAL](mereghetti2005) recorded a direct pulse and a lunar echo 2.8 seconds apart. The flight splits that delay evenly for illustration. The globe and Moon keep their separation and sizes. The enlarged spacecraft marks a possible receiving point near Earth. Its position is illustrative. Zero marks the direct detection. The Moon encounter time and simultaneous atmospheric response are approximations.',
    ),
    citedParagraph(
      '[Radio measurements](inan2007) trace the change in Earth’s ionosphere. Colours show invisible radiation. The blue sheet marks the leading edge. The lit layer of air is exaggerated. The gold shell shows light scattered from the Moon. Surface maps from NASA’s [Blue Marble](blueMarble) and [CGI Moon Kit](moonKit).',
    ),
  );
}
