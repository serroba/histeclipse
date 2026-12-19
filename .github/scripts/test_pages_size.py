import io
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

from pages_size import check


class PagesSizeTest(unittest.TestCase):
    def test_counts_nested_data_maps_and_empty_files_at_the_limit(self):
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()) as report:
            dist = Path(tmp)
            (dist / "index.html").write_bytes(b"<html>")
            (dist / "data").mkdir()
            (dist / "data" / "index.json").write_bytes(b"[]")
            (dist / "assets").mkdir()
            (dist / "assets" / "app.js.map").write_bytes(b"{}")
            (dist / ".nojekyll").touch()
            self.assertEqual(check(dist, budget=10), 0)
            self.assertIn("4 files and 10 bytes", report.getvalue())
            self.assertEqual(check(dist, budget=9), 1)
            self.assertIn("::error::Pages build exceeds", report.getvalue())

    def test_rejects_an_empty_or_missing_build(self):
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()):
            self.assertEqual(check(Path(tmp)), 1)
            self.assertEqual(check(Path(tmp) / "missing"), 1)
