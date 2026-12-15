import os
import tempfile
import unittest
from unittest.mock import patch

import empty_files
from empty_files import built, empty, main


class EmptyFilesTest(unittest.TestCase):
    def test_reads_the_built_files(self):
        self.assertEqual(built("assets/b.js\n\n/index.html\nassets/a.css\nassets/b.js\n"),
                         ["assets/a.css", "assets/b.js", "index.html"])

    def test_names_each_empty_or_failed_answer_by_place(self):
        def ask(path, address):
            if path == "index.html" and address:
                return 200, 0
            if path == "assets/a.js" and not address:
                return 404, 12
            if path == "assets/c.js":
                raise OSError("timed out")
            return 200, 100

        found = empty(["index.html", "assets/a.js", "assets/c.js", "assets/ok.js"],
                      {"origin": "1.2.3.4", "edge": None}, ask)
        self.assertEqual(sorted(found), [
            "edge: assets/a.js (HTTP 404)",
            "edge: assets/c.js (timed out)",
            "origin: assets/c.js (timed out)",
            "origin: index.html (empty)",
        ])

    def test_writes_the_result_and_fails_only_when_strict(self):
        with tempfile.TemporaryDirectory() as tmp:
            files = os.path.join(tmp, "files.txt")
            output = os.path.join(tmp, "out.txt")
            with open(files, "w", encoding="utf-8") as listing:
                listing.write("index.html\n")
            with patch.object(empty_files, "fetch", return_value=(200, 0)):
                self.assertEqual(main([files, "--host", "x.org", "--output", output]), 0)
                self.assertEqual(main([files, "--host", "x.org", "--strict"]), 1)
            with patch.object(empty_files, "fetch", return_value=(200, 5)):
                self.assertEqual(main([files, "--host", "x.org", "--output", output, "--strict"]), 0)
            with open(output, encoding="utf-8") as out:
                self.assertEqual(out.read(), "origin=true\nedge=true\nempty=true\n"
                                             "origin=false\nedge=false\nempty=false\n")

    def test_asks_only_the_edge_when_told(self):
        asked = []
        with patch.object(empty_files, "fetch", side_effect=lambda host, path, address: asked.append(address) or (200, 0)):
            with tempfile.TemporaryDirectory() as tmp:
                files = os.path.join(tmp, "files.txt")
                with open(files, "w", encoding="utf-8") as listing:
                    listing.write("index.html\n")
                self.assertEqual(main([files, "--host", "x.org", "--edge-only", "--strict"]), 1)
        self.assertEqual(asked, [None])


if __name__ == "__main__":
    unittest.main()
