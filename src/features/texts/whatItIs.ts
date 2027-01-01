/**
 * The line under a search result's title: what kind of text it is, and where and when it leads.
 *
 * Pure: no DOM.
 */

import { anchorLabel } from '../../text/anchors';
import type { Anchor, Passage, PassageKind } from '../../text/passages';

const KINDS: Readonly<Record<PassageKind, string>> = {
  why: 'How the site shows it',
  moon: 'Moon',
  'dwarf-planet': 'Dwarf planet',
  eclipse: 'Eclipse record',
  mission: 'Mission',
  story: 'A story to play',
  telescope: 'Telescope',
  extinction: 'Mass extinction',
  animal: 'An animal’s story',
  find: 'A fossil find',
  'human-find': 'A human find',
  'deep-sky': 'Beyond our Galaxy',
};

/** Whether an anchor says more than "Earth": a place, a time, another body, or what it is. */
function telling(anchor: Anchor): boolean {
  return (
    anchor.body !== 'earth' ||
    anchor.at !== undefined ||
    anchor.when !== undefined ||
    anchor.label !== undefined
  );
}

/** What a passage of a black hole in the Milky Way is, by its id: the rest of the deep sky lies
 * beyond the Galaxy. */
function inGalaxy(id: string): string | undefined {
  if (id.startsWith('blackhole:')) return 'Milky Way · Stellar black hole';
  return id.startsWith('disputed:') ? 'Milky Way · Disputed black hole' : undefined;
}

export function whatItIs({ id, kind, anchors: [first] }: Passage): string {
  const place = first === undefined || !telling(first) ? [] : [anchorLabel(first)];
  return inGalaxy(id) ?? [KINDS[kind], ...place].join(' · ');
}
