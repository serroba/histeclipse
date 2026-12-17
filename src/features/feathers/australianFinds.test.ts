import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/feathers.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { withFigure } from '../findFigures';
import { FEATHER_FIGURES } from './figures';
import { featherPassages } from './passages';
import { featherMarks, findCard } from './view';

const DATA = sites as StoryFinds;

describe('Australian museum feathers', () => {
  it('opens from search at its reconstructed southern location, with a museum image and credit', () => {
    const passage = featherPassages(DATA).find((entry) => entry.id === 'feather:koonwarra');
    expect(passage?.text).toContain('Museums Victoria P 250624');
    expect(passage?.text).toContain('polar Australia');
    expect(passage?.anchors[0]?.pick).toBe('feather:koonwarra');
    expect(passage?.anchors[0]?.view).toContain('ma=118');
    expect(passage?.anchors[0]?.at?.[0]).toBeLessThan(-60);
    expect(featherMarks(DATA, 118).some((mark) => mark.find.id === 'koonwarra')).toBe(true);
    expect(featherMarks(DATA, 0).some((mark) => mark.find.id === 'koonwarra')).toBe(false);

    const card = findCard(DATA, 'koonwarra', 118);
    expect(card).not.toBeNull();
    if (card === null) throw new Error('No Koonwarra card');
    const shown = withFigure(card, FEATHER_FIGURES.koonwarra, '/histeclipse/');
    expect(shown.image?.src).toBe('/histeclipse/pictures/finds/feathers/koonwarra-p250624.jpg');
    expect(shown.image?.credit).toContain('Martin Kundrat, CC BY 4.0');
    expect(shown.image?.credit).toContain('unmodified');
    expect(shown.links).toContainEqual({
      label: 'Explore specimen P 250624 — Museums Victoria',
      href: 'https://collections.museumsvictoria.com.au/specimens/2086969',
    });
    expect(shown.links.some((link) => link.label.includes('full size'))).toBe(true);
    expect(
      shown.links.some((link) => link.href === 'https://creativecommons.org/licenses/by/4.0/'),
    ).toBe(true);
  });

  it('separates the fossil’s evidence, the assemblage and its modern collection', () => {
    const card = findCard(DATA, 'koonwarra');
    const facts = new Map(card?.facts);
    expect(facts.get('Feathers')).toContain('stage not assigned');
    expect(facts.get('Context')).toContain('assemblage');
    expect(facts.get('Collection')).toContain('in storage, not on display');
    expect(facts.get('Place')).toContain('approximately');
  });
  it('continues to Sydney’s younger feather with a licensed photograph from the paper', () => {
    const passage = featherPassages(DATA).find((entry) => entry.id === 'feather:mcgraths-flat');
    expect(passage?.text).toContain('Australian Museum AM F.145096');
    expect(passage?.anchors[0]?.view).toContain('ma=13.5');
    expect(passage?.anchors[0]?.at?.[0]).toBeLessThan(-30);
    const card = findCard(DATA, 'mcgraths-flat', 13.5);
    if (card === null) throw new Error('No McGraths Flat card');
    expect(new Map(card.facts).get('When')).toContain('11–16 million');
    const shown = withFigure(card, FEATHER_FIGURES['mcgraths-flat'], '/');
    expect(shown.image?.src).toBe('/pictures/finds/feathers/mcgraths-flat.webp');
    expect(shown.image?.credit).toContain(SOURCES.mccurry2022.name);
    expect(shown.image?.credit).toContain('Fig. 4A');
    expect(shown.image?.credit).toContain('CC BY 4.0');
    expect(shown.links.some((link) => link.href === 'https://doi.org/10.1126/sciadv.abm1406')).toBe(
      true,
    );
  });
});
