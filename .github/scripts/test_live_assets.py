import hashlib
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import live_assets
from live_assets import Built, Served, check, differs, main, manifest, read_manifest

BODY = b"body { color: red }"
SHA = hashlib.sha256(BODY).hexdigest()
GOOD = Served(200, len(BODY), SHA)


class LiveAssetsTest(unittest.TestCase):
    def test_lists_every_built_asset_with_its_hash_and_length(self):
        with tempfile.TemporaryDirectory() as tmp:
            dist = Path(tmp)
            (dist / "assets" / "sub").mkdir(parents=True)
            (dist / "assets" / "a.css").write_bytes(BODY)
            (dist / "assets" / "sub" / "b.js").write_bytes(b"")
            (dist / "index.html").write_bytes(b"<html>")
            text = manifest(dist)
        self.assertEqual(text, f"{SHA} {len(BODY)} assets/a.css\n"
                               f"{hashlib.sha256(b'').hexdigest()} 0 assets/sub/b.js\n")
        self.assertEqual(read_manifest(text)["assets/a.css"], Built(SHA, len(BODY)))

    def test_refuses_a_path_outside_assets(self):
        for path in ["index.html", "assets/../index.html", "assets/a.js?x=1", "https://x.org/a"]:
            with self.assertRaises(ValueError):
                read_manifest(f"{SHA} 1 {path}\n")

    def test_names_how_a_served_file_differs(self):
        built = Built(SHA, 141962)
        self.assertEqual(differs(built, Served(200, 0, "")), "served 0 bytes (empty), expected 141962")
        self.assertEqual(differs(built, Served(200, 10, "x")), "served 10 bytes, expected 141962")
        self.assertEqual(differs(built, Served(404, 9, "x")), "HTTP 404, expected 141962 bytes")
        self.assertEqual(differs(built, Served(0, 0, "", "timed out")),
                         "failed (timed out), expected 141962 bytes")
        self.assertIn("different SHA-256", differs(built, Served(200, 141962, "x")))
        self.assertIsNone(differs(Built(SHA, len(BODY)), GOOD))
        self.assertIsNone(differs(Built(hashlib.sha256(b"").hexdigest(), 0),
                                  Served(200, 0, hashlib.sha256(b"").hexdigest())))

    def test_a_healthy_site_is_asked_once_and_never_purged(self):
        built = {f"assets/{n}.js": Built(SHA, len(BODY)) for n in range(5)}
        asked, purged, slept = [], [], []
        wrong = check(built, lambda path: asked.append(path) or GOOD, purged.append, slept.append)
        self.assertEqual((wrong, sorted(asked), purged, slept), ({}, sorted(built), [], []))

    def test_purges_only_what_differs_and_asks_again_after_each_pause(self):
        built = {"assets/a.css": Built(SHA, len(BODY)), "assets/b.js": Built(SHA, len(BODY))}
        answers = {"assets/a.css": [Served(200, 0, ""), Served(200, 0, ""), GOOD]}
        asked, purged, slept = [], [], []

        def ask(path):
            asked.append(path)
            return answers[path].pop(0) if path in answers else GOOD

        wrong = check(built, ask, purged.append, slept.append, backoff=(1, 2, 4))
        self.assertEqual(wrong, {})
        self.assertEqual(purged, [["assets/a.css"], ["assets/a.css"]])
        self.assertEqual(slept, [1, 2])
        self.assertEqual(asked.count("assets/b.js"), 1)

    def test_names_what_still_differs_after_every_try(self):
        built = {"assets/a.css": Built(SHA, 141962)}
        purged, slept = [], []
        wrong = check(built, lambda path: Served(200, 0, ""), purged.append, slept.append,
                      backoff=(1, 2, 4))
        self.assertEqual(wrong, {"assets/a.css": "served 0 bytes (empty), expected 141962"})
        self.assertEqual((len(purged), slept), (3, [1, 2, 4]))

    def test_a_dry_run_compares_once_without_purging(self):
        built = {"assets/a.css": Built(SHA, 141962)}
        slept = []
        wrong = check(built, lambda path: Served(200, 0, ""), None, slept.append)
        self.assertEqual((list(wrong), slept), (["assets/a.css"], []))

    def test_check_fails_on_a_difference_and_needs_a_token_to_purge(self):
        with tempfile.TemporaryDirectory() as tmp:
            listing = os.path.join(tmp, "built-assets.txt")
            with open(listing, "w", encoding="utf-8") as out:
                out.write(f"{SHA} {len(BODY)} assets/a.css\n")
            with patch.object(live_assets, "fetch", return_value=GOOD):
                self.assertEqual(main(["check", listing, "--host", "x.org", "--dry-run"]), 0)
            with patch.object(live_assets, "fetch", return_value=Served(200, 0, "")):
                self.assertEqual(main(["check", listing, "--host", "x.org", "--dry-run"]), 1)
            with patch.dict(os.environ, {"CLOUDFLARE_API_TOKEN": ""}), self.assertRaises(SystemExit):
                main(["check", listing, "--host", "x.org", "--zone", "z"])


if __name__ == "__main__":
    unittest.main()
