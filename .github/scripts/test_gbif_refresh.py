"""Tests for the monthly refresh of the living records from GBIF's snapshot."""

import json
import tempfile
import unittest
import urllib.parse
from pathlib import Path

import gbif_refresh


class MonthsTest(unittest.TestCase):
    def test_reads_the_month_of_a_snapshots_folder(self) -> None:
        self.assertEqual(gbif_refresh.month_of("occurrence/2026-11-01"), "2026-11-01")
        self.assertEqual(gbif_refresh.month_of(""), "")

    def test_reads_the_month_served_and_the_month_counted(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            served = Path(folder) / "living-birds.json"
            self.assertEqual(gbif_refresh.served_month(served), "")
            served.write_text(json.dumps({"id": "birds"}))
            self.assertEqual(gbif_refresh.served_month(served), "")
            served.write_text(json.dumps({"download": {"key": "occurrence/2026-11-01"}}))
            self.assertEqual(gbif_refresh.served_month(served), "2026-11-01")
            counted = Path(folder) / "snapshot.json"
            counted.write_text(json.dumps({"folder": "occurrence/2026-12-01", "records": 5}))
            self.assertEqual(gbif_refresh.counted_month(counted), "2026-12-01")

    def test_writes_only_a_later_month_than_the_one_served_unless_asked(self) -> None:
        self.assertTrue(gbif_refresh.is_new("2026-12-01", "2026-11-01", force=False))
        self.assertTrue(gbif_refresh.is_new("2026-12-01", "", force=False))
        self.assertFalse(gbif_refresh.is_new("2026-11-01", "2026-11-01", force=False))
        self.assertFalse(gbif_refresh.is_new("2026-10-01", "2026-11-01", force=False))
        self.assertTrue(gbif_refresh.is_new("2026-11-01", "2026-11-01", force=True))


class TextsTest(unittest.TestCase):
    def test_the_link_opens_the_pull_request_from_the_branch_already_written(self) -> None:
        link = gbif_refresh.compare_url("serroba/histeclipse", "gbif-snapshot/2026-12-01", "A title", "A body\nCloses #9.")
        base, query = link.split("?", 1)
        self.assertEqual(base, "https://github.com/serroba/histeclipse/compare/main...gbif-snapshot/2026-12-01")
        fields = urllib.parse.parse_qs(query)
        self.assertEqual(fields["expand"], ["1"])
        self.assertEqual(fields["title"], ["A title"])
        self.assertEqual(fields["body"], ["A body\nCloses #9."])

    def test_the_pull_request_closes_the_issue_and_names_its_run(self) -> None:
        body = gbif_refresh.pull_request_body("2026-12-01", 42, "https://example.org/run")
        self.assertIn("snapshot of 2026-12-01", body)
        self.assertIn("(https://example.org/run)", body)
        self.assertIn("Closes #42.", body)

    def test_the_issue_says_what_was_found_and_links_the_pull_request(self) -> None:
        body = gbif_refresh.issue_body(
            "2026-12-01", ["living birds: 699 of 723"], "https://example.org/pr", "https://example.org/run"
        )
        self.assertIn("**2026-12-01**", body)
        self.assertIn("`gbif-snapshot/2026-12-01`", body)
        self.assertIn("- living birds: 699 of 723", body)
        self.assertIn("[Open the pull request](https://example.org/pr)", body)
        self.assertIn("(no summary)", gbif_refresh.issue_body("2026-12-01", [], "l", "r"))

    def test_picks_each_groups_line_from_the_pipelines_output(self) -> None:
        output = (
            "living birds: 699 of 723 living genera with cells\n"
            "  living mammals: 732 of 770 living genera with cells\n"
            "wrote where 1431 living genera are recorded to ../public/data/life-stories\n"
        )
        self.assertEqual(
            gbif_refresh.summary_of(output),
            ["living birds: 699 of 723 living genera with cells"],
        )


if __name__ == "__main__":
    unittest.main()
