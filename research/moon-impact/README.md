# The Moon-forming impact, simulated

The simulation the Moon's formation clock plays for the canonical case. A body of 0.133 Earth masses strikes a proto-Earth of 0.887 at 45°, at the speed it takes to escape the pair. The setup follows [Kegerreis et al. 2022](https://doi.org/10.3847/2041-8213/ac8d96).

- `impact.cpp` runs it, by smoothed-particle hydrodynamics: 100,000 particles of rock and iron with their own gravity, pressure and shocks. The materials follow the Tillotson equation of state, with the constants of [Reinhardt & Stadel 2017](https://doi.org/10.1093/mnras/stx322). It needs only a C++20 compiler.
- `look.py` measures a run (the disc, its iron, how much came from Theia, Earth's spin) and draws a sheet of moments.
- `export.py` packs a run for the site, with its credit beside it.

## Run it again

```sh
clang++ -std=c++20 -O3 -mcpu=native -ffast-math -fno-finite-math-only -Wall -o impact impact.cpp
mkdir run && ./impact run n=100000 after=10.2
python look.py run 6,8,10
mkdir stage && python export.py run stage/canonical.bin 17000
```

The Python needs NumPy and Pillow, which `data-pipeline/` has. The run takes about an hour on ten cores and writes 666 MB of snapshots: keep them in the archive, out of the repository. `resume=5.2` goes on from the snapshot at that hour. The threads add in no fixed order, so a new run differs in its last digits, and in time in its details. The same snapshots always export to the same file.

Publish the export in [histeclipse-earth](https://github.com/serroba/histeclipse-earth#the-moon-forming-impact), following [Updating the Moon-forming impact](../../docs/scientific-providers.md#updating-the-moon-forming-impact).

## What came out

| Hours after the hit | In orbit, lunar masses | Iron in it | From Theia |
| ------------------: | ---------------------: | ---------: | ---------: |
|                   6 |                   2.21 |       1.4% |        66% |
|                   8 |                   2.16 |       1.5% |        66% |
|                  10 |                   2.11 |       1.5% |        65% |

Earth is left turning in about five hours. Energy drifts by less than 0.1%, and angular momentum by 0.2%.

## What not to trust

- **The clump.** About 1.8 of the lunar masses in orbit are in one clump. Whether such clumps form, last or become the Moon depends on the number of particles: Kegerreis et al. needed over three million for the answer to settle. This run cannot say.
- **The heat.** Temperature is estimated from the energy above the cold curve, with a rough allowance for vapour. It only sets the colours.
- **What is left out.** The strength of rock, chemistry, radiation, and any spin before the impact.
- **The rest of the clock.** After ten hours the disc settling and the Moon gathering are drawn, not simulated.
