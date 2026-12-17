import { ancestry, type Lineage, type Lineages } from '../../data/lineages';
import { element } from '../../ui/dom';
import './fossilPortrait.css';

// Original group emblems. These illustrate a relative, not the anatomy of each fossil.
const shapes = {
  Mammalia:
    'M3 34 Q10 33 17 27 Q25 21 32 21 L31 16 Q31 10 38 15 Q42 12 45 18 C59 12 73 15 78 26 Q83 40 94 35 Q103 30 109 35 C97 32 96 46 78 38 L69 44 75 49 61 49 57 42 62 37 Q45 41 38 35 L31 45 24 45 30 41 30 33 19 31 Q7 38 3 34Z',
  Carnivora:
    'M3 24 L13 20 18 12 19 6 26 14 Q34 16 40 21 Q57 23 68 20 Q78 16 86 23 C95 32 101 33 109 28 Q104 42 87 36 L81 33 82 41 89 51 80 51 72 40 71 33 59 35 42 34 36 47 37 51 27 51 31 47 31 35 21 26 9 28Z',
  Lagomorpha:
    'M13 31 Q15 22 26 19 Q16 7 19 2 Q25 1 33 16 Q33 1 39 2 Q44 4 41 22 L46 27 C62 15 79 12 88 28 Q99 22 98 32 Q99 38 91 37 L87 44 90 49 55 49 Q56 44 67 43 L47 40 32 49 22 49 33 39 34 34 Q17 38 13 31Z',
  Equidae:
    'M4 26 L15 12 15 5 21 10 26 6 25 12 Q35 13 42 23 Q56 27 73 21 Q85 17 94 25 Q101 26 107 45 L99 41 93 30 87 36 82 41 88 52 82 52 76 41 77 31 70 36 58 37 45 34 42 51 36 51 37 35 30 44 25 50 20 50 25 42 29 33 25 20 20 21 9 31Z',
  Chiroptera:
    'M1 5 Q18 6 37 20 L49 23 48 14 54 18 60 14 59 23 71 20 Q90 6 109 5 Q99 14 103 27 Q87 21 85 38 Q71 27 65 45 L55 38 49 49 45 39 Q32 30 25 40 Q24 24 7 28 Q11 15 1 5Z',
  Cetacea:
    'M2 27 Q8 16 27 16 L54 17 67 8 64 18 Q85 23 92 15 Q94 7 106 6 L99 16 109 23 Q99 24 93 21 Q73 36 50 35 L36 45 41 35 Q13 37 2 27Z',
  Proboscidea:
    'M8 48 Q19 52 17 31 Q12 30 15 22 L23 13 Q30 5 44 10 Q73 4 86 17 L96 39 91 36 86 26 85 50 75 50 69 33 49 35 47 50 37 50 35 31 Q22 42 9 33 Q22 36 28 27 L24 27 Q24 56 8 48Z',
  Dinosauria:
    'M2 27 Q25 29 46 19 Q59 13 73 20 L82 10 87 6 100 7 108 14 105 17 92 16 102 20 86 21 78 28 84 33 77 32 72 28 64 32 60 41 68 49 57 49 52 41 54 30 47 31 38 42 44 46 32 46 36 36 39 29 Q17 34 2 27Z',
  Sauropoda:
    'M1 40 Q18 37 38 22 Q54 11 72 23 Q79 30 88 8 Q94 0 107 8 L107 12 98 11 C89 17 92 37 77 36 L78 50 71 50 66 35 49 36 45 50 38 50 39 32 Q17 43 1 40Z',
  Ammonoidea:
    'M68 31 Q86 25 99 31 Q86 29 75 35 Q89 33 101 42 Q86 37 73 39 Q86 43 90 51 Q80 44 66 43 C42 63 13 35 30 12 C46 -8 80 6 68 31Z M61 29 C68 12 44 5 36 21 C30 39 56 47 58 29 C60 18 44 17 44 28 Q48 21 53 27 C56 39 34 34 41 22 C48 12 61 20 61 29Z',
  Trilobita:
    'M12 28 Q14 6 35 5 L45 8 48 6 54 9 58 7 64 11 69 9 75 13 79 12 Q94 14 100 28 Q94 42 79 44 L75 43 69 47 64 45 58 49 54 47 48 50 45 48 35 51 Q14 50 12 28Z M34 10 Q46 28 34 46 Q52 28 34 10Z M47 23 L90 27 47 26Z M47 30 L90 29 47 33Z',
};

// The three original genus profiles in the globe's fossil journey.
const profiles = new Map(
  Object.entries({
    Triceratops:
      'M1 36Q21 28 35 19Q60 4 89 17L96 21Q92 9 100 5L103 8L106 5L109 8L114 7L117 13L120 15L118 19L124 22L142 15L131 25L134 28L145 27L137 32L143 37L141 42L135 39Q129 43 116 40L108 36L106 46L110 56L115 59L104 59L98 49L96 41L90 42L87 56L92 61L81 61L80 51L80 45Q63 48 54 42L50 51L55 59L58 61L45 61L40 49L41 43L33 47L30 56L34 60L25 60L25 47L31 38L30 30Q16 34 1 36Z',
    Tyrannosaurus:
      'M1 8Q12 19 30 20C53 21 58 9 81 14Q92 17 103 14L113 6L123 4L139 7L146 12L146 19L142 21L140 19L138 21L135 19L133 21L128 20L122 19L135 25L142 24L139 28L130 28L117 24Q113 34 100 35L105 41L111 39L108 44L101 44L93 37L81 37L75 41L82 50L79 57L90 62L74 62L74 54L61 45L58 37L51 46L41 49L37 59L45 63L30 63L36 45L47 40L49 30C27 31 11 24 1 8Z',
    Carnotaurus:
      'M1 17Q26 27 50 17Q68 9 91 16Q103 21 115 13L121 8L117 1L128 6L132 2L133 8L142 10L145 19L140 22L128 20L142 25L136 28L124 26L114 31L104 35L106 40L102 40L98 35L84 37L76 35L80 43L71 52L74 59L83 63L69 63L64 50L68 43L58 36L52 44L40 46L30 58L38 62L23 62L36 41L45 39L51 28Q19 31 1 17Z',
  }),
);
const groups = new Map(Object.entries(shapes));
const ns = 'http://www.w3.org/2000/svg';

function silhouette(outline: string, viewBox: string): SVGSVGElement {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('fill-rule', 'evenodd');
  path.setAttribute('d', outline);
  svg.append(path);
  return svg;
}

/** Prefer a genus profile, then its closest illustrated group. */
export function lineageSilhouette(
  tree: Lineages,
  index: number,
): { name: string; svg: SVGSVGElement } | null {
  for (const { name } of ancestry(tree, index).toReversed()) {
    const profile = profiles.get(name);
    if (profile !== undefined) return { name, svg: silhouette(profile, '0 0 148 65') };
    const group = groups.get(name);
    if (group !== undefined) return { name, svg: silhouette(group, '0 0 110 56') };
  }
  return null;
}

/** The button names the genus. The profile is decorative and inherits its colour. */
export function fossilPortrait(lines: Lineages, node: Lineage): HTMLElement {
  const icon = element('span', { class: 'fossil-portrait', 'aria-hidden': 'true' });
  const art = lineageSilhouette(lines, node.index);
  if (art) icon.append(art.svg);
  return icon;
}
