import io
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

from pages_size import check, move_maps


class PagesSizeTest(unittest.TestCase):
    def test_separates_only_built_debug_maps_before_measuring(self):
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()) as report:
            dist = Path(tmp) / "dist"
            saved = Path(tmp) / "maps"
            chunk = dist / "assets" / "nested" / "app.js"
            chunk.parent.mkdir(parents=True)
            chunk.write_bytes(b"run()")
            source_map = chunk.with_suffix(".js.map")
            source_map.write_bytes(b"{}")
            (dist / "assets" / "terrain.map").write_bytes(b"123")
            (dist / "other.js.map").write_bytes(b"45")
            move_maps(dist, saved)
            self.assertEqual((saved / "assets/nested/app.js.map").read_bytes(), b"{}")
            self.assertFalse(source_map.exists())
            self.assertEqual(chunk.read_bytes(), b"run()")
            self.assertEqual(check(dist, budget=12), 0)
            self.assertIn("3 files and 10 bytes", report.getvalue())
            self.assertIn("assets/: 8 bytes", report.getvalue())
            self.assertIn("remaining: 2 bytes", report.getvalue())
            self.assertEqual(check(dist, budget=9), 1)

    def test_rejects_missing_maps_and_a_destination_in_the_site(self):
        with tempfile.TemporaryDirectory() as tmp:
            dist = Path(tmp) / "dist"
            with self.assertRaisesRegex(ValueError, "outside"):
                move_maps(dist, dist / "maps")
            with self.assertRaisesRegex(ValueError, "No JavaScript"):
                move_maps(dist, Path(tmp) / "maps")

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
