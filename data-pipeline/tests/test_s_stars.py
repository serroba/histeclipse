"""The orbits of the stars round Sagittarius A*, read from the paper's table."""
# ruff: noqa: E501 - the table is the paper's own lines, kept whole

import io
import tarfile

import pytest

from histeclipse_pipeline.s_stars import manifest, paper_tex, parse_orbits

TABLE = r"""
\label{orbitsTable}
{\scriptsize
\begin{tabular}{lcccccccccc}
Star& $a$['']& $e$& $i\,[^\circ]$& $\Omega\,[^\circ]$& $\omega\,[^\circ]$& $t_P$[yr]& $T$[yr]&Sp&$m_K$&r\\
\hline
S2&$0.1255\pm0.0009$&$0.8839\pm0.0019$&$134.18\pm0.40$&$226.94\pm0.60$&$65.51\pm0.57$&$2002.33\pm0.01$&$16.00\pm0.02$&e&13.95&1.13\\
S31&$0.449\pm0.010$&$0.5497\pm0.0025$&$109.03\pm0.27$&$137.16\pm0.30$&$308.0\pm3.0$&$2018.07\pm0.14$&$108.\pm1.2$&e&15.7&3.16\\
S39&$0.370\pm0.015$&$0.9236\pm0.0021$&$89.36\pm0.73$&$159.03\pm0.10$&$23.3\pm3.8$&$2000.06\pm0.06$&$81.1\pm1.5$& &16.8&3.27\\
S111&$-12.3\pm8.4$&$1.092\pm0.064$&$102.68\pm0.40$&$52.34\pm0.75$&$132.4\pm3.3$&$1947.7\pm4.5$&$N.A..$&l&13.8&0.97\\
\end{tabular}
}
"""


def test_reads_each_orbit_with_its_errors() -> None:
    rows = parse_orbits(TABLE)
    assert [row[0] for row in rows] == ["S2", "S31", "S39", "S111"]
    assert rows[0] == (
        "S2",
        0.1255,
        0.0009,
        0.8839,
        0.0019,
        134.18,
        226.94,
        65.51,
        2002.33,
        0.01,
        16.0,
        "e",
        13.95,
    )
    # A value printed without decimals, and a star with no spectral type.
    assert rows[1][10] == 108.0
    assert rows[2][11] is None
    # S111's orbit is open: no period.
    assert rows[3][1] == -12.3
    assert rows[3][10] is None


def test_refuses_a_table_it_does_not_understand() -> None:
    with pytest.raises(ValueError, match="value and its error"):
        _ = parse_orbits(TABLE.replace("$0.1255\\pm0.0009$", "0.1255"))
    with pytest.raises(ValueError, match="11 columns"):
        _ = parse_orbits(TABLE.replace("&13.95&1.13", "&13.95"))
    with pytest.raises(ValueError, match="closed orbit"):
        _ = parse_orbits(TABLE.replace("$16.00\\pm0.02$", "$N.A..$"))


def _archive(files: dict[str, bytes]) -> bytes:
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode="w:gz") as tar:
        for name, body in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(body)
            tar.addfile(info, io.BytesIO(body))
    return out.getvalue()


def test_reads_the_paper_from_its_source_archive() -> None:
    assert paper_tex(_archive({"f1.pdf": b"%PDF", "paper.tex": TABLE.encode()})) == TABLE
    with pytest.raises(KeyError):
        _ = paper_tex(_archive({"other.tex": b""}))


def test_describes_the_orbits_with_the_black_hole() -> None:
    described = manifest(parse_orbits(TABLE))
    assert described["massMillionSuns"] == 4.28
    assert described["distanceKpc"] == 8.32
    assert described["columns"][0] == "star"
    assert len(described["columns"]) == len(described["stars"][0])
    assert described["sources"] == ["gillessen2017"]
