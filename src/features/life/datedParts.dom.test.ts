// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { parseLife } from '../../data/lifeStories';
import { datedSection, fossilsBeside, oldestFinds } from './datedParts';
import { loadLifeDated, readingsOf } from './lifeDated';
import { storyOf, type Story } from './story';
import { plainText } from '../../sources/cite';

const body = readFileSync('public/data/life-stories/dated-mammals.json', 'utf8');
const served = await loadLifeDated('dated-mammals.json', () => Promise.resolve(new Response(body)));
const mammals = parseLife(
  JSON.parse(readFileSync('public/data/life-stories/mammals.json', 'utf8')),
);

const pbdbOf = (name: string): number =>
  mammals.nodes.find((node) => node.name === name)?.pbdb ?? -1;

function told(clade: string, focus: string | null = null): Story {
  const story = storyOf(mammals, pbdbOf(clade), focus === null ? null : pbdbOf(focus));
  if (story === null) throw new Error(`no story of ${clade}`);
  return story;
}

function drawn(story: Story, goTo = vi.fn()) {
  const subject = story.focus ?? story.clade;
  const root = document.createElement('div');
  root.append(...datedSection(story, subject, readingsOf(served, mammals, subject), goTo));
  const all = (selector: string): HTMLElement[] => [
    ...root.querySelectorAll<HTMLElement>(selector),
  ];
  return { root, all, goTo };
}

describe('when DNA dates it, in a story’s panel', () => {
  it('has a heading, a word on what it is, and each dating apart', () => {
    const { root, all } = drawn(told('Equidae'));
    expect(root.querySelector('h3')?.textContent).toBe('When DNA dates it');
    expect(all('.life-dated-view h4').map((each) => each.textContent)).toEqual([
      plainText('[Upham et al. 2019](upham2019), node-dated'),
      plainText('[Upham et al. 2019](upham2019), tip-dated'),
    ]);
    expect(all('.life-dated-view')[0]?.querySelectorAll('li[data-ma]')).toHaveLength(2);
  });

  it('says whom the line split from, and when, with its range', () => {
    const { all } = drawn(told('Equidae'));
    const [split, branched] = all('.life-dated-view')[0]?.querySelectorAll('li') ?? [];
    expect(split?.textContent).toMatch(
      /^Its line splits offEquidae split from .*Ceratomorpha.* about 39 million years ago \(\d+ to \d+\)\.$/,
    );
    expect(branched?.textContent).toMatch(/^Its kinds branchIts kinds in the tree first branched/);
  });

  it('says a line split from the rest of a lineage that holds it', () => {
    const { all } = drawn(told('Proboscidea'));
    expect(all('.life-dated-view li')[0]?.textContent).toMatch(
      /split from the rest of .*Afrotheria/,
    );
  });

  it('dates the kind picked out in a story, not the story’s lineage', () => {
    const { all } = drawn(told('Felidae', 'Panthera'));
    expect(all('.life-dated-view li')[0]?.textContent).toMatch(
      /^Its line splits offPanthera split/,
    );
  });

  it('goes to a dating’s time', () => {
    const { all, goTo } = drawn(told('Equidae'));
    all('.life-dated-view .life-chapter')[0]?.click();
    expect(goTo).toHaveBeenLastCalledWith(38.5, null);
  });

  it('says how the oldest fossils told stand against each split', () => {
    const { all } = drawn(told('Equidae'));
    expect(all('.life-dated-fossils')).toHaveLength(2);
    expect(all('.life-dated-fossils')[0]?.textContent).toMatch(/^The oldest fossils told here/);
  });

  it('has no section for a lineage no view dates, and no split for the mammals as a whole', () => {
    expect(drawn(told('Canidae', 'Canis')).root.children).toHaveLength(0);
    const { all } = drawn(told('Mammalia'));
    // One moment in each dating: the first branching, no split.
    const moments = all('.life-dated-view li').map((each) => each.textContent);
    expect(moments).toHaveLength(2);
    expect(moments.every((each) => each.startsWith('Its kinds branch'))).toBe(true);
    expect(all('.life-dated-fossils')).toHaveLength(0);
  });

  it('finds the oldest finds of the kind picked out, else of the story', () => {
    const cats = told('Felidae', 'Panthera');
    const panthera = cats.focus;
    if (panthera === null) throw new Error('no focus');
    expect(oldestFinds(cats, panthera)).toBe(10);
    expect(oldestFinds(cats, cats.clade)).toBe(30);
  });

  it('puts the oldest fossils before, within or after a split, in words', () => {
    expect(fossilsBeside(15, [10, 8, 12])).toMatch(
      /older than this split: the fossils and this dating disagree\.$/,
    );
    expect(fossilsBeside(10, [10, 8, 12])).toMatch(/fall within the range of this split\.$/);
    expect(fossilsBeside(5, [10, 8, 12])).toBe(
      'The oldest fossils told here are about 5 million years old, at least 3 million years after this split.',
    );
  });
});
