"""The IAU's names of the stars round the Sun, read from the Working Group's table."""
# ruff: noqa: RUF001 - the designations are the table's own, in Greek letters

import pytest

from histeclipse_pipeline.star_names import manifest, parse_names

HEAD = (
    "<tr><th>proper names</th><th>NEC+</th><th>Designation</th><th>HIP</th><th>Bayer ID</th></tr>"
)


ROW = (
    "<tr><td><a href='#'>{name}</a></td><td>1</td><td>HR 1</td><td>{hip}</td><td>{bayer}</td></tr>"
)


def _page(*rows: tuple[str, str, str]) -> str:
    body = "".join(ROW.format(name=name, hip=hip, bayer=bayer) for name, hip, bayer in rows)
    return (
        f"<p>before</p><table><thead>{HEAD}</thead>{body}</table><table><tr><td>x</td></tr></table>"
    )


def test_reads_each_name_with_its_number_and_designation() -> None:
    names = parse_names(_page(("Sirius", "32349", "α CMa"), ("Barnard&#39;s Star", "87937", "")))
    assert names == {32349: ("Sirius", "α CMa"), 87937: ("Barnard's Star", None)}


def test_leaves_out_a_star_with_no_hipparcos_number() -> None:
    assert parse_names(_page(("Sirius", "32349", "α CMa"), ("Cervantes", "", "μ Ara"))) == {
        32349: ("Sirius", "α CMa")
    }


@pytest.mark.parametrize("order", [1, -1])
def test_keeps_the_brighter_star_of_two_under_one_number(order: int) -> None:
    pair = [("Izar", "72105", "ε Boo"), ("Pulcherrima", "72105", "ε Boo B")]
    names = parse_names(_page(*pair[::order]))
    assert names == {72105: ("Izar", "ε Boo")}


def test_refuses_two_names_for_one_star() -> None:
    with pytest.raises(ValueError, match="two names for HIP 32349"):
        _ = parse_names(_page(("Sirius", "32349", "α CMa"), ("Dog Star", "32349", "α CMa")))


def test_refuses_a_page_without_the_table() -> None:
    with pytest.raises(ValueError, match="no table of names"):
        _ = parse_names("<table><tr><th>name</th></tr></table>")


def test_gives_each_named_star_by_its_row() -> None:
    result = manifest({32349: ("Sirius", "α CMa"), 91262: ("Vega", "α Lyr")}, [32349, 30438, 91262])
    assert result["of"] == 3
    assert result["columns"] == ["index", "hip", "name", "bayer"]
    assert result["stars"] == [(0, 32349, "Sirius", "α CMa"), (2, 91262, "Vega", "α Lyr")]
    assert result["sources"] == ["iauStarNames", "esaHipparcosCatalogue", "hipparcos"]
