import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import leadJson from '../../public/data/ice-lead.json';
import { IceLeadSchema, leadAt, loadIceLead } from './iceLead';

const { cores } = v.parse(IceLeadSchema, leadJson);

describe('the lead in Greenland’s ice (#2079)', () => {
  it('Given the served file, Then it loads from its address, the core that shows Rome first', async () => {
    const fetchJson = vi.fn(() => Promise.resolve(new Response(JSON.stringify(leadJson))));
    const loaded = await loadIceLead('/', fetchJson);
    expect(fetchJson).toHaveBeenCalledWith('/data/ice-lead.json');
    expect(loaded.cores.map(({ id }) => id)).toEqual(['renland', 'hans-tausen']);
  });

  it('Given each core, Then its steps follow on from 1100 BCE to where its ice ends', () => {
    const ends = cores.map(({ points }) => [points[0]?.[0], points.at(-1)?.[1]]);
    expect(ends).toEqual([
      [-1099, 1833],
      [-1099, 1995],
    ]);
    for (const { points } of cores) {
      points.slice(1).forEach(([first], index) => {
        expect(first).toBe((points[index]?.[1] ?? 0) + 1);
      });
    }
  });

  it('Given a year, Then Renland says it to 1833, Hans Tausen after, and neither outside them', () => {
    expect(leadAt(cores, 110)?.core.id).toBe('renland');
    expect(leadAt(cores, 1833)?.core.id).toBe('renland');
    expect(leadAt(cores, 1834)?.core.id).toBe('hans-tausen');
    expect(leadAt(cores, -1200)).toBeNull();
    expect(leadAt(cores, 1996)).toBeNull();
  });
});
