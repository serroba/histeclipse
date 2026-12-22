"""On the archive host, run python3 ocean_ice.py RAW_DIR > oceanSeries.json.

Inputs from https://dap.ceda.ac.uk/badc/ar6_wg1/data/spm/spm_08/v20210809/
panel_b/sia_arctic_september_SSP*.csv and panel_c/phos_global_SSP*.csv.
Copy only the output to src/features/climateFutures/. Source ar6Spm8 (CC BY 4.0).
"""

import csv
import hashlib
import json
import math
import sys
from pathlib import Path

DIGESTS = {
    "phos_global_SSP1_1_9.csv": "ad1ae71deb7bfd50dee175140a631aed82ab0901a233f2dbaeed7390f93900dc",
    "phos_global_SSP1_2_6.csv": "5ec8e8fa94ea14313e5ab142686df9c5fb7c828ad37756416e8d6c71e933af69",
    "phos_global_SSP2_4_5.csv": "dd0cdbb54ab54e832d774a2fec2a68520f32bea6f7ddcc2d298455a750d49af0",
    "phos_global_SSP3_7_0.csv": "b0fb97cc03fec067cd16b505566d2c3fdb2fd352c73a1b4aaf180ed68bc1bc40",
    "phos_global_SSP5_8_5.csv": "05cd01d0b19b95ad79421143fd8eba846d1e9a466e74f3c5b8c49933312e3e3d",
    "sia_arctic_september_SSP1_1_9.csv": "5ef7cb62726cbdf5013eb8f0e87b0dd65cfbbcebf55464ec77af5b95cc15abad",
    "sia_arctic_september_SSP1_2_6.csv": "e7ec386a751ab6408c55d67daa056cd33725f59eaa770e24a56e4b26a0dbd80d",
    "sia_arctic_september_SSP2_4_5.csv": "9d5db028eb4cde3fe84c4ae191f1b94603ae0308086d4e59cb95af413d4d81ab",
    "sia_arctic_september_SSP3_7_0.csv": "8552476cde7a9967168e8b5e3e1cb1e63a4f29fa429f623c1938a2d2d1d3606b",
    "sia_arctic_september_SSP5_8_5.csv": "04d000fdfa5370bc331880c0ee5100dfc72c3225e09ca26c7166f50e132153fa",
}


def read(folder, name):
    raw = (folder / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != DIGESTS[name]:
        raise ValueError(f"Unexpected bytes in {name}")
    rows = csv.reader(raw.decode("utf-8").splitlines())
    if next(rows) != ["Year", "5%", "Mean", "95%"]:
        raise ValueError(f"Unexpected columns in {name}")
    data = []
    for expected, row in enumerate(rows, 2015):
        year, low, mean, high = map(float, row)
        if year != expected or not 0 <= low <= mean <= high or not math.isfinite(high):
            raise ValueError(f"Invalid {name} row at {expected}")
        data.append([round(n, 3) for n in (mean, low, high)])
    if len(data) != 85:
        raise ValueError(f"Expected 2015–2099 in {name}")
    return data


def build(folder):
    result = {}
    for path in ("SSP1-1.9", "SSP1-2.6", "SSP2-4.5", "SSP3-7.0", "SSP5-8.5"):
        code = path.replace("-", "_").replace(".", "_")
        result[path] = {
            "ice": read(folder, f"sia_arctic_september_{code}.csv"),
            "ph": read(folder, f"phos_global_{code}.csv"),
        }
    return {"start": 2015, "paths": result}


if __name__ == "__main__":
    print(json.dumps(build(Path(sys.argv[1])), separators=(",", ":")))
