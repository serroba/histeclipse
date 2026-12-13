// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { anchorMa, MILESTONES, nextMilestone } from '../deepTime/milestones';
import type { MarkerCardContent } from './markerCard';
import { createMilestonePanel } from './milestonePanel';
import { linksIn } from '../test/links';

const [first] = MILESTONES;
if (first === undefined) throw new Error('no milestones');
const at = anchorMa(first);

describe('the milestone panel', () => {
  it('keeps its cards while the same milestones stay near, as deep time plays', () => {
    const panel = createMilestonePanel({
      onMa: () => undefined,
      onWatchFormation: () => undefined,
      onCard: () => undefined,
    });
    panel.render(at, 540);
    const cards = [...panel.root.querySelectorAll('article')];
    expect(cards.length).toBeGreaterThan(0);
    // A moment later, a hair along: the same milestones, the same elements.
    panel.render(at - 0.001, 540);
    expect([...panel.root.querySelectorAll('article')]).toEqual(cards);
    expect(panel.root.querySelector('article')).toBe(cards[0]);
  });

  it('builds new cards once other milestones are near', () => {
    const panel = createMilestonePanel({
      onMa: () => undefined,
      onWatchFormation: () => undefined,
      onCard: () => undefined,
    });
    panel.render(at, 540);
    const before = panel.root.querySelector('article');
    // Far from any milestone the panel says so.
    panel.render(-1e6, 540);
    expect(panel.root.querySelectorAll('article')).toHaveLength(0);
    expect(panel.root.querySelector('summary')?.textContent).toBe('Milestones: none near here');
    panel.render(at, 540);
    expect(panel.root.querySelector('article')).not.toBe(before);
  });

  it('steps to the milestone before or after the moment shown', () => {
    // One with milestones on both sides, so both buttons are live.
    const middle = MILESTONES.find(
      (one) =>
        nextMilestone(anchorMa(one), 1, 540) !== null &&
        nextMilestone(anchorMa(one), -1, 540) !== null,
    );
    if (middle === undefined) throw new Error('no milestone between two others');
    const ma = anchorMa(middle);
    const onMa = vi.fn();
    const panel = createMilestonePanel({ onMa, onWatchFormation: vi.fn(), onCard: vi.fn() });
    panel.render(ma, 540);
    const [earlier, later] =
      panel.root.querySelectorAll<HTMLButtonElement>('button.milestone-step');
    earlier?.click();
    later?.click();
    const before = nextMilestone(ma, 1, 540);
    const after = nextMilestone(ma, -1, 540);
    if (before === null || after === null) throw new Error('unreachable');
    expect(onMa.mock.calls).toEqual([[anchorMa(before)], [anchorMa(after)]]);
  });

  it('says where an estimate’s number comes from, when not stated outright', () => {
    const quoted = MILESTONES.find(({ estimates }) =>
      estimates.some(({ basis }) => basis === 'stage'),
    );
    if (quoted === undefined) throw new Error('no milestone dated by a stage');
    const panel = createMilestonePanel({
      onMa: () => undefined,
      onWatchFormation: () => undefined,
      onCard: () => undefined,
    });
    panel.render(anchorMa(quoted), 540);
    expect(panel.root.textContent).toContain('the source names a geological stage');
  });

  it('Given the end-Permian extinction, Then its estimate says it was dated by uranium–lead, which opens that method’s card with the paper (#1485)', () => {
    const onCard = vi.fn();
    const permian = MILESTONES.find(({ id }) => id === 'end-permian-extinction');
    if (permian === undefined) throw new Error('no end-Permian extinction');
    const panel = createMilestonePanel({ onMa: vi.fn(), onWatchFormation: vi.fn(), onCard });
    panel.render(anchorMa(permian), 540);
    const article = panel.root.querySelector('[data-milestone="end-permian-extinction"]');
    expect(article?.querySelector('.milestone-dated')?.textContent).toBe(' Dated by: Uranium–lead');
    article?.querySelector<HTMLButtonElement>('.milestone-method')?.click();
    const card = onCard.mock.calls[0]?.[0] as MarkerCardContent | undefined;
    expect(card?.title).toBe('How was this dated? Uranium–lead');
    expect(card?.facts[0]?.[1]).toMatch(
      /^Extinction, Meishan, China .*\(Burgess, Bowring & Shen 2014/,
    );
    expect(card?.links[0]?.href).toBe('https://doi.org/10.1073/pnas.1317692111');
  });

  it('Given an estimate dated by two methods, Then both are offered, in a list', () => {
    const snowball = MILESTONES.find(({ id }) => id === 'snowball-earth');
    if (snowball === undefined) throw new Error('no snowball Earth');
    const panel = createMilestonePanel({
      onMa: vi.fn(),
      onWatchFormation: vi.fn(),
      onCard: vi.fn(),
    });
    panel.render(anchorMa(snowball), 540);
    const dated = [...panel.root.querySelectorAll('.milestone-dated')].map(
      (each) => each.textContent,
    );
    expect(dated).toContain(' Dated by: Uranium–lead, Rhenium–osmium');
  });

  it('offers to watch Earth and the Moon form on their two cards, and on no other (#1218)', () => {
    const onWatchFormation = vi.fn();
    const panel = createMilestonePanel({ onMa: vi.fn(), onWatchFormation, onCard: vi.fn() });
    panel.render(4510, 4568, 0);
    const watch = [...panel.root.querySelectorAll<HTMLButtonElement>('.milestone-watch')];
    expect(watch.length).toBeGreaterThan(0);
    expect(watch[0]?.closest('[data-milestone]')?.getAttribute('data-milestone')).toMatch(
      /^(solar-system-formation|moon-forming-impact)$/,
    );
    watch[0]?.click();
    expect(onWatchFormation).toHaveBeenCalledTimes(1);
    panel.render(66, 540);
    expect(panel.root.querySelector('.milestone-watch')).toBeNull();
  });
});

it('puts the Snowball Earth scenes with their own estimates and retains the evidence', () => {
  const panel = createMilestonePanel({ onMa: vi.fn(), onWatchFormation: vi.fn(), onCard: vi.fn() });
  panel.render(640, 4600);
  const snowball = panel.root.querySelector('[data-milestone="snowball-earth"]');
  for (const [asset, episode] of [
    ['sturtian', 'Sturtian glaciation'],
    ['marinoan', 'Marinoan glaciation'],
  ] as const) {
    const estimate = snowball?.querySelector(`img[src$="/${asset}-960.webp"]`)?.closest('li');
    expect(estimate?.textContent).toContain(episode);
    expect(linksIn(estimate)).toContainEqual({
      label: 'Hoffman et al. 2017, Science Advances 3',
      href: 'https://doi.org/10.1126/sciadv.1600983',
    });
  }
  expect(snowball?.textContent).toContain('slushball');
});
