"""Discovery, run identity, and reproduction in the optional PR report."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from browser_work import baseline, changes, inventory, measured, rerun, summary
from ci_metrics import last_dependency


class BrowserWorkTest(unittest.TestCase):
    def setUp(self):
        self.declaration = {"file": "zoom.spec.ts", "project": "mobile", "line": 9, "titles": ["tap"]}
        self.test = {"file": "zoom.spec.ts", "project": "mobile", "line": 9,
                     "title": "mobile › zoom.spec.ts › tap", "outcome": "flaky",
                     "attempts": [{"retry": 0, "durationMs": 1000, "status": "failed"},
                                  {"retry": 1, "durationMs": 500, "status": "passed"}]}

    def test_moves_between_profiles_and_duplicate_titles_count_separately(self):
        before = [self.declaration, dict(self.declaration, project="desktop")]
        after = [self.declaration] * 2
        weights = {"scenarioCosts": {}, "defaultSeconds": 10}
        table = changes(after, before, weights)
        self.assertIn("| desktop | 0 | 0 | 1 | 0 | 0.0 |", table)
        self.assertIn("| mobile | 2 | 1 | 0 | 2 | 20.0 |", table)
        self.assertIn("| mobile | 2 | ? | ? | 2 | 20.0 |", changes(after, [], weights))
        with self.assertRaises(ValueError):
            inventory({"revision": "older", "tests": after}, "new")

    def test_the_base_list_comes_from_its_own_push_to_main(self):
        sha = "a" * 40
        calls = []

        def gh(args, **_):
            calls.append(args)
            if args[2] == "download":
                folder = Path(args[args.index("--dir") + 1])
                folder.mkdir(parents=True)
                (folder / "timings-list.json").write_text(json.dumps({"revision": listed, "tests": [self.declaration]}))
            return type("Result", (), {"stdout": '[{"databaseId": 7}]'})

        for listed, expected in [(sha, [self.declaration]), ("b" * 40, [])]:
            with TemporaryDirectory() as tmp, patch("browser_work.subprocess.run", side_effect=gh):
                self.assertEqual(baseline("owner/repo", sha, Path(tmp) / "base"), expected)
        self.assertIn("push", calls[0])
        self.assertIn("acceptance-list", calls[1])

    def test_attempts_include_retries_and_skips_are_separate(self):
        skipped = dict(self.test, outcome="skipped", attempts=[{"status": "skipped"}])
        report = {"tests": [self.test, skipped]}
        text = "\n".join(measured([report], [self.declaration] * 2, 1))
        self.assertIn("1.5 s** across 2 attempts. Retries **1**", text)
        self.assertIn("unstarted in these reports **1**", text)
        self.assertIn("e2e/zoom.spec.ts:9 --project=mobile", text)
        self.assertNotIn("Partial", text)

    def test_only_matching_declarations_get_a_command(self):
        for field, value in [("title", "edited"), ("line", 10), ("project", "desktop-120hz")]:
            report = {"tests": [dict(self.test, **{field: value})]}
            text = "\n".join(measured([report], [self.declaration], 1))
            self.assertNotIn("pnpm", text)
        for file, title in [("zoom.spec.ts", "smoke @live"), ("bad;exit.spec.ts", "tap")]:
            test = dict(self.test, file=file, title=title)
            command = rerun(test, {("mobile", file, 9, title)})
            self.assertNotIn("pnpm", command)

    def test_partial_artifacts_and_previous_attempts_cannot_be_counted_as_complete(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertIn("not scheduled", summary(root, 0, 4, 1, "abc", "", "repo")[0])
            folder = root / "timings-ci-1"
            folder.mkdir()
            report = {"runId": "4", "runAttempt": "1", "commit": "abc", "partition": "1",
                      "platform": "linux", "schemaVersion": 1, "tests": [self.test]}
            (folder / "timings.json").write_text(json.dumps(report))
            for attempt, expected in [(1, "1/2"), (2, "0/2")]:
                text = "\n".join(summary(root, 2, 4, attempt, "abc", "", "repo"))
                self.assertIn(expected, text)
                self.assertIn("Partial", text)
                self.assertNotIn("pnpm", text)

    def test_dependency_ties_ignore_the_gate_skips_and_reports(self):
        job = {"name": "Web", "conclusion": "success", "created_at": "2026-01-01T01:00:00Z",
               "started_at": "2026-01-01T01:00:10Z", "completed_at": "2026-01-01T01:00:40Z"}
        rows = last_dependency([job, dict(job, name="Coverage"), dict(job, name="CI OK"),
                                dict(job, name="CI metrics"), dict(job, conclusion="skipped")])
        self.assertEqual(len(rows), 3)
        self.assertIn("queue 10 s · execution 30 s", rows[0])
        self.assertIn("Coverage", rows[1])
