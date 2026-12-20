"""Generate the lazy universe viewer's small expansion table, without network access.

Run python3 scripts/expansion.py to regenerate, or pass --check to verify it.
Equations: https://arxiv.org/abs/astro-ph/9905116 (sections 4 and 10).
Parameters: https://arxiv.org/abs/1807.06209 (Table 2, final column).
"""

import argparse
import json
from math import fsum, sqrt
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "src" / "astro" / "expansion-v1.json"
# Same approximations as histeclipse-universe 1.0.1. Represent radiation by a
# constant effective density parameter, omitting the massive-neutrino transition.
H0 = 67.66
HUBBLE_TIME = 3.085677581491367e19 / H0 / (365.25 * 86400 * 1e9)  # Gyr
MATTER = 0.3111
# Photons at T₀ = 2.7255 K (Fixsen 2009) plus neutrinos at N_eff = 3.046, at h = 0.6766:
# Ωγ h² = 2.47e-5, times 1 + 0.2271 N_eff, gives 9.14e-5.
RADIATION = 0.0000914
LAMBDA = 1 - MATTER - RADIATION
LAST_SCATTERING_Z = 1089.8
INTERVALS = 512


def elapsed(start, stop, *, conformal):
    """Integrate dt or dt/a over an interval of scale factor a (Simpson's rule).

    Factoring a² into the square root keeps the integrand finite at a = 0.
    The particle horizon needs the integral from zero, even for the first row.
    """
    steps = 256 if start == 0 else 8
    width = (stop - start) / steps

    def value(a):
        return (1 if conformal else a) / sqrt(RADIATION + MATTER * a + LAMBDA * a**4)

    interior = fsum(value(start + i * width) * (4 if i % 2 else 2) for i in range(1, steps))
    return (value(start) + interior + value(stop)) * width * HUBBLE_TIME / 3


def table():
    age = conformal = previous = 0
    rows = []
    for i in range(INTERVALS + 1):
        # Logarithmic spacing resolves the rapid changes near last scattering.
        scale = (1 + LAST_SCATTERING_Z) ** (i / INTERVALS - 1)
        age += elapsed(previous, scale, conformal=False)
        conformal += elapsed(previous, scale, conformal=True)
        rows.append([round(age, 12), round(scale, 12), round(conformal, 10)])
        previous = scale
    return {
        "schemaVersion": 1,
        "sources": ["planck2018Cosmology", "hogg1999Distances", "fixsen2009Cmb"],
        "h0KmPerSecPerMpc": H0,
        "omegaMatter": MATTER,
        "omegaRadiation": RADIATION,
        "lastScatteringZ": LAST_SCATTERING_Z,
        "columns": ["ageGyr", "scale", "conformalGyr"],
        "rows": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    values = table()
    if args.check:
        if json.loads(OUTPUT.read_text()) != values:
            raise SystemExit("Stale expansion table. Run python3 scripts/expansion.py")
        return
    rows = values.pop("rows")
    # Keep arrays on one line to match the repository's JSON formatter.
    fields = [f'  "{name}": {json.dumps(value)}' for name, value in values.items()]
    fields.append('  "rows": [\n' + ",\n".join("    " + json.dumps(r) for r in rows) + "\n  ]")
    contents = "{\n" + ",\n".join(fields) + "\n}\n"
    OUTPUT.write_text(contents.replace("e-0", "e-"))


if __name__ == "__main__":
    main()
