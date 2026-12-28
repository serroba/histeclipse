# Genome browser selection trial · December 2026

**Keep the current PR selection.** The four targeted stories have focused replacements,
but we found very few changes where we could establish that the browser paths were isolated.
There is no new gate or workflow. Removing the offline replay would have no effect on selection.

## What we tested

The [feature tests](../src/features/genomes/index.dom.test.ts) check story identity, dating,
sources, place, people and the way back. The [pilot](https://github.com/serroba/histeclipse/issues/2473)
caught both an incorrect Hazleton year and a destination changed to Gurgy. Genuine browser
questions remain, including URL wiring, focus, visibility and integration with the camera.

The hypothetical rule omits only the exact desktop declarations for Hazleton North, Mtwapa,
Çatalhöyük and La Caleta. It retains Gurgy, the neighbouring cemeteries, Roopkund’s two
dates, every other desktop journey and every mobile and 120 Hz execution. No GPU, push,
nightly or release job changes. Only changes confined to the independent performance tools
or a short list of unrelated spec files qualify. All app changes run everything. A feature
folder alone cannot exclude shared CSS, navigation, assets or startup effects.

The [replay](../.github/scripts/genome_trial.py) needs a complete change list and exact
candidate multiplicities in both discovery and timing reports. Ambiguous and renamed files
keep the full set. Replaying the paths from #1053 (playback), #1485 (dating filter),
#2217 (year navigation) and the four story changes #2250, #2255, #2260 and #2270 kept
all cases. The synthetic retry test demonstrates how a missed signal would be reported.

## Result

We sampled 40 complete first attempts between Actions runs 52122290356 and 52375515079,
with 14 Linux partitions and two workers. We included failed attempts, and excluded incomplete
reports and reruns. The selection changed over time, so we compared each run against its own
executions and checked the four exact story titles against current discovery.

| Measured across all 40        | Hypothetical reduction |
| ----------------------------- | ---------------------: |
| 25,095 selected executions    |                      8 |
| 280,692.5 seconds of attempts |  91.3 seconds (0.033%) |
| 560 Linux partition builds    |                      0 |

Only [a profiling change](https://github.com/serroba/histeclipse/actions/runs/52373010667)
and [a cosmic web spec change](https://github.com/serroba/histeclipse/actions/runs/52182539575)
qualified. There were 63 retries, 38 flaky outcomes, six unexpected outcomes and 25 skips.
The failures were in climate futures, phone, terms and name rules. No failure, skip or
retry would have been omitted. Neither qualifying run exercised a failing candidate.
In particular, passing on all four stories in all 40 runs is weak evidence about rare faults.

Even removing the four cases indiscriminately would save under 1% of the sampled attempt
time. The safe rule saves about two seconds per PR averaged across this sample. It changes
no local edit command. An extra dependency in required CI, rollback logic and another
selection policy to maintain are hard to justify for that return. Focus on the cheap feature
tests and better partitioning. Reconsider only with a broader proven replacement map or a
larger measured benefit. A real before/after gate comparison remains unavailable while the
selection is unchanged.

## Repeat locally

Collect one folder per PR run with the 14 extracted reports named `timings-ci-1.json`
through `timings-ci-14.json`. Use the tested merge SHA from those files, not a later PR head.
For each folder, save `gh api "repos/serroba/histeclipse/commits/$SHA?per_page=100"`
as `diff.json`. The replay treats a full page, a mismatched revision or a commit without
two parents as unknown. Use only full PR runs and a fresh folder for the cohort.

```sh
env -u BASE_URL E2E_SCOPE=acceptance pnpm exec playwright test --list --reporter=json > /tmp/acceptance.json
python3 -B .github/scripts/genome_trial.py /tmp/acceptance.json /path/to/cohort/*
```

Review each `missed` entry, including retries. Never enable a rule with an unexplained miss.
The reported milliseconds sum attempts, which may run in parallel. They cannot establish a
wall-time or billing improvement.
