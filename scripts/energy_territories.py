"""Rebuild the globe-only territorial supplements from the private archive.

See docs/energy-metabolism.md. Requires Poppler, Python 3.11+ and pnpm.
"""
import csv
from datetime import date
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys
from zipfile import ZipFile

from energy_proxies import ROOT, populations

DEST = ROOT / "src/features/energy"


def checked(path, digest):
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Review source edition for {path.name}")
    return path


def pdf(path, digest):
    return subprocess.check_output(
        ["pdftotext", "-layout", str(checked(path, digest)), "-"], encoding="utf-8"
    )


def montenegro(folder, people):
    raw = pdf(folder / "bal.pdf", "dddff3168a93da596093a759672463f85b04c26907149a6d0e71b59e87302b9f")
    table = raw.split("Tabela 3.4: Potrošnja energije", 1)[1].split("U poređenju sa zemljama", 1)[0]
    years = [1990, *range(1997, 2005)]

    def row(label):
        line, = [line for line in table.splitlines() if line.strip().startswith(label)]
        return [Decimal(s.replace(",", ".")) for s in re.findall(r"\d+,\d+", line)]

    sectors = [row(k) for k in ("Industrija", "Saobraćaj", "Opšta potrošnja")]
    table = table.split("Tabela 3.5:", 1)[1]
    totals = row("UKUPNO")
    result = []
    for y, pj, *inputs in zip(years, totals, *sectors, strict=True):
        if abs(sum(inputs) - pj) > Decimal("0.02") or pj <= 0:
            raise ValueError(f"Review Montenegro sector totals for {y}")
        seconds = (date(y + 1, 1, 1) - date(y, 1, 1)).days * 86400
        result.append(dict(year=y, mw=round(float(pj) * 1e9 / seconds, 1), residents=people[str(y)]))
    return result


def ukraine(folder):
    hashes = [
        "6f7eb80138b90a52853117d43eb0a20ae6975938d8082e425d46592cb5cbe7bd",
        "9118c4b4f366626f686b8003944c6340ebc03e5fdd7b201a66b7cf1f84af8026",
        "b55737ffb191a028b23367f04724b5597e4a5350b3ce94558407cb2fb63c3e3d",
        "28bdef071779f1115fc6e0bcad088803df2e8dc5e28529a1eb0674e0556582f7",
    ]
    result = {}
    for y, digest in enumerate(hashes, 2015):
        raw = pdf(folder / f"hh{y % 100}.pdf", digest)
        match = re.search(r"^Україна\s+(\d{5},\d) +100,0 .*? (\d,\d\d) *$", raw, re.M)
        if not match:
            raise ValueError(f"Review national household row for {y}")
        thousands, size = [Decimal(n.replace(",", ".")) for n in match.groups()]
        result[y] = round(thousands * 1000 * size)
    return result


def commodities(path, digest, area, first, last):
    """Transaction 12 alone. Factors apply to the reported thousand tonnes, TJ or GWh."""
    rows = {y: {} for y in range(first, last + 1)}
    for r in csv.DictReader(checked(path, digest).read_text().splitlines()):
        year = int(r["TIME_PERIOD"])
        if year > 2024:
            continue
        values = rows[year]
        carrier = r["COMMODITY"]
        if (r["REF_AREA"] != area or r["TRANSACTION"] != "12" or r["FREQ"] != "A"
                or carrier in values or (r["UNIT_MULT"], r["UNIT_MEASURE"])
                not in {("3", "TN"), ("3", "M3"), ("0", "TJ"), ("0", "GWHR")}):
            raise ValueError(r)
        tj = Decimal(r["OBS_VALUE"]) * Decimal(r["CONVERSION_FACTOR"])
        # UNSD publishes gas on a gross basis. Use net heat for the balance.
        values[carrier] = tj * Decimal("0.9") if carrier == "3000" else tj
    return rows


def liechtenstein(folder, people):
    digest = "44674d0f0bbbbc2554f8250cbc823a3de8c440221abd880391f039889db768ca"
    rows = commodities(folder / "un/438.csv", digest, "438", 1990, 2024)
    path = checked(folder / "out.json", "ec0d52c1a8155d760fb5411e0cad090be1fe954e99b4e3a9f2ad10ce1af5a831")
    national = {(int(r["key"][0]), int(r["key"][2])): r["values"][0]
                for r in json.loads(path.read_text(encoding="utf-8-sig"))["data"] if r["key"][1] == "0"}
    result = []
    for year, values in rows.items():
        expected = {"3000", "5110", "7000"}
        expected.update(k for k, first in [("DS", 1997), ("8000", 2009), ("5300", 2013)] if year >= first)
        if set(values) != expected:
            raise ValueError((year, values))
        # Replace no UN item. Petrol, diesel, heating oil, LPG and historic coal only.
        codes = [2, 3, 4, 7] + ([15] if year <= 2011 else [])
        local = sum(int(national[year, code]) for code in codes)
        result.append(dict(mwh=local, tj=round(float(sum(values.values())), 4), residents=people[str(year)]))
    return result


def overseas(folder, codes, people):
    editions = {
        "GLP": "532141bab30e76d968dea9a07ef1d124960bf2a03f519ec31e9ab3bf337de840",
        "MYT": "4bf67dcea64f292c1b59cff4b41ac8180c4f210d1e79fc355b2301a9ac35b23c",
        "GUF": "2daa53e782cc4013a690c5bcc092f7be192adfd5b1e21f9eb913b041590d0641",
        "MTQ": "0844f78c8889a1f15d7343ee09371f42c8d3e2187d2d5254d2b0b9d97d48552e",
        "REU": "4f021d3fd84ff0f58008356c243555c3c01edfecac245a261d26fdc456845621",
    }
    result = {}
    for code, digest in editions.items():
        area = codes[code]
        rows = commodities(folder / f"{area}.csv", digest, area, 1990, 2010)
        members = ("GLP", "BLM", "MAF") if code == "GLP" else (code,)
        result[code] = []
        previous = None
        for year, values in rows.items():
            if not {"4630", "4652", "4670", "7000"} <= values.keys():
                raise ValueError((year, values))
            residents = sum(people[k][str(year)] for k in members)
            result[code].append(dict(year=year, tj=round(float(sum(values.values())), 5),
                                     residents=residents, changed=previous != values.keys()))
            previous = values.keys()
    return result


def pacific(folder, people):
    countries = json.loads((ROOT / "public/data/energy-metabolism.json").read_text())["countries"]
    result = []
    editions = {
        "MNP": "54037a9887011067eaed5e378e1427b4f9ffc5dfe57e0bd1e6d78b2fbc87f512",
        "FSM": "bf97e8ddd6e54770095c8d9ab91dea3d4a775333485ec42c66785fd01b4d996f",
        "PLW": "901f549c23887d9d5a0071147ea56c10068eebd60ea11ac0f68dd0ac5b5e43c3",
        "MHL": "6159131a0b7902796c73a4277b0691de10ca9d3e44d40302d6af5580e27e8273",
    }
    for code, digest in editions.items():
        area = "584" if code == "MHL" else countries[code]["area"]
        rows = commodities(folder / f"{area}.csv", digest, area, 1992, 2024)
        for year, values in rows.items():
            tj = sum(values.values())
            if code == "MHL":
                if set(values) != {"4630", "4652", "4661", "4670", "5150", "7000"} or tj <= 0:
                    raise ValueError(year)
                result.append(dict(year=year, tj=round(float(tj), 4), residents=people[str(year)]))
            elif abs(float(tj) - countries[code]["tj"][year - 1990]) > 0.001:
                raise ValueError((code, year, tj))
    return result


def generation(folder):
    digest = "fa3afd0abedb7004f8b317ef2b1299ab3b490905eea4cc38e5d9f136e8ff14fd"
    raw = checked(folder / "582all.csv", digest).read_text()
    rows = {int(r["TIME_PERIOD"]): int(r["OBS_VALUE"]) for r in csv.DictReader(raw.splitlines())
            if r["COMMODITY"] == "7000" and r["TRANSACTION"] == "019" and r["UNIT_MEASURE"] == "GWHR"}
    if set(rows) != {1990, 1991}:
        raise ValueError(rows)
    return [rows[1990], rows[1991]]


def namibia(folder):
    path = checked(folder / "INTL.zip", "cad34382f994e332b1d9ee49c0a64c014ddf794ed43b9ff78260e7267095595a")
    with ZipFile(path) as bundle:
        series, = [json.loads(line) for line in bundle.open("INTL.txt")
                   if b'"series_id":"INTL.2-2-NAM-BKWH.A"' in line]
    if series["units"] != "billion kilowatthours" or series["copyright"] != "None":
        raise ValueError("Review EIA units and permissions")
    return round(dict(series["data"])["1990"] * 1000)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    codes = dict(MNE="499", LIE="438", MHL="584", GLP="312", BLM="652", MAF="663",
                 MYT="175", GUF="254", MTQ="474", REU="638")
    people = populations(Path(sys.argv[2]), {k: {"area": v} for k, v in codes.items()}, set(codes))
    payload = dict(montenegro=montenegro(folder, people["MNE"]),
                   ukraine=ukraine(folder / "more2786"),
                   liechtenstein=liechtenstein(folder / "more2788", people["LIE"]),
                   marshall=pacific(folder / "more2789", people["MHL"]),
                   overseas=overseas(folder / "unmore2789", codes, people),
                   trustGenerationGWh=generation(folder / "unmore2789"),
                   namibia1990GWh=namibia(folder / "more2789"))
    target = DEST / "territoryInputs.json"
    target.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n")
    subprocess.run(["pnpm", "exec", "prettier", "--write", str(target)], cwd=ROOT, check=True)
