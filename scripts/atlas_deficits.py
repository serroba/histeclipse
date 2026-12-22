"""Build regional dry-spell summaries from the same pinned Atlas runs as seasons."""

from statistics import median, quantiles

from atlas_regions import HEADER, OUTPUT, regions, write
from atlas_seasons import BASELINE, PATHS, inputs, members
from histeclipse_pipeline.rain_deficits import rain_deficits

PERIODS = [2020, 2040, 2060, 2080]


def spread(values):
    present = [v for v in values if v is not None]
    if len(present) < 2:
        return None
    cuts = quantiles(present, n=10, method="inclusive")
    return [round(x, 1) for x in (median(present), cuts[0], cuts[-1])]


def summarize(monthly, i):
    data = {
        exp: {
            member: {date: values[i] for date, values in series.items()}
            for member, series in runs.items()
        }
        for exp, runs in monthly.items()
    }
    history = data["historical"]
    windows = [("historical", BASELINE)] + [(exp, y) for exp in PATHS for y in PERIODS]
    rows = []
    for exp, start in windows:
        events = [
            stats
            for member, future in data[exp].items()
            if member in history
            and (stats := rain_deficits(history[member], future, start)) is not None
        ]
        rows.append(
            [
                spread(e.per_decade for e in events),
                spread(e.months for e in events),
                spread(e.shortfall for e in events),
            ]
        )
    return rows


def main():
    ids = [area["id"] for area in regions()]
    monthly = members(inputs(), "pr", ids)
    write(
        OUTPUT.parent / "rain-deficits/index.json",
        {
            **HEADER,
            "credit": HEADER["credit"]
            + " Thanks to WCRP, WGCM, CMIP6 modelling groups, ESGF and their funders.",
            "changes": (
                "Site calculation on monthly land and sea regional precipitation. "
                "Runs of at least two months below each model's 1995–2014 calendar-month "
                "20th percentile. Runs clipped to each window. Events per decade, mean "
                "months and cumulative mm below threshold per event on a 365-day calendar. "
                "Model median, P10, P90 for at least two runs with data. Historical first, "
                "then scenario and start year in listed order. Future runs require matching history."
            ),
            "baseline": "1995–2014",
            "scenarios": list(PATHS.values()),
            "starts": PERIODS,
            "regions": {code: summarize(monthly, i) for i, code in enumerate(ids)},
        },
    )


if __name__ == "__main__":
    main()
