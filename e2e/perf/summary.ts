/** Compact, local rendering measurements. Preserve the first visit separately: its context
 * starts empty and only this visit can carry the cost of the optional CPU profiler. */
import type { Sample } from './measure';

type Phase = Pick<
  Sample['active'],
  'ms' | 'taskMs' | 'scriptMs' | 'layoutMs' | 'styleMs' | 'draws'
>;
interface Reading {
  readonly active: Phase;
  readonly activeCpuSamples: number | null;
  readonly settle: Phase & { readonly quiet: boolean };
  readonly rest: Phase;
}

/** Missing counters must never appear as zero work, or change the denominator silently. */
export function median(values: (number | null)[]): number | null {
  const sorted = values.filter((n) => n !== null).sort((a, b) => a - b);
  if (sorted.length !== values.length) return null;
  const middle = sorted.length / 2;
  const a = sorted[Math.ceil(middle) - 1];
  const b = sorted[Math.floor(middle)];
  return a === undefined || b === undefined ? null : (a + b) / 2;
}

function phases(samples: readonly Reading[]) {
  function measured(key: 'active' | 'settle' | 'rest') {
    const rows = samples.map((sample) => sample[key]);
    return {
      elapsedMs: median(rows.map((row) => row.ms)),
      mainTaskMs: median(rows.map((row) => row.taskMs)),
      mainScriptMs: median(rows.map((row) => row.scriptMs)),
      layoutMs: median(rows.map((row) => row.layoutMs)),
      styleMs: median(rows.map((row) => row.styleMs)),
      webglDraws: median(rows.map((row) => Object.values(row.draws).reduce((a, b) => a + b, 0))),
    };
  }
  return {
    samples: samples.length,
    settled: samples.filter((sample) => sample.settle.quiet).length,
    active: measured('active'),
    settle: measured('settle'),
    rest: measured('rest'),
  };
}

export function summarize(samples: readonly Reading[]): {
  schemaVersion: 1;
  sampleCount: number;
  firstVisit: ReturnType<typeof phases> & { activeCpuSamples: number | null };
  warmVisits: ReturnType<typeof phases> | null;
  unmeasured: readonly string[];
} {
  const [first, ...warm] = samples;
  if (first === undefined) throw new Error('The rendering audit needs at least one sample');
  return {
    schemaVersion: 1,
    sampleCount: samples.length,
    firstVisit: { ...phases([first]), activeCpuSamples: first.activeCpuSamples },
    warmVisits: warm.length === 0 ? null : phases(warm),
    unmeasured: ['worker CPU', 'transfer or copying', 'loading or decode', 'GPU time'],
  };
}
