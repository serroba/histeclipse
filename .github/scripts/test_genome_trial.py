"""Safety limits for the offline story selection experiment."""
import unittest

from genome_trial import CANDIDATES, CONTROLS, proposed, replay


class GenomeTrialTest(unittest.TestCase):
    def setUp(self):
        titles = [c.split(" › ")[-1] for c in sorted(CANDIDATES)] + list(CONTROLS)
        self.tests = [{"project": "desktop", "file": "genomes.spec.ts", "titles": [title]}
                      for title in titles]
        self.file = {"filename": "e2e/perf/measure.ts", "status": "modified"}

    def test_controls_and_other_projects_always_stay(self):
        others = [{**self.tests[0], "project": p} for p in ["mobile", "desktop-120hz"]]
        self.assertEqual(proposed(self.tests + others, [self.file], 1), self.tests[4:] + others)

    def test_ambiguous_or_changed_selection_keeps_everything(self):
        for tests in [self.tests[1:], self.tests[:-1], self.tests * 2,
                      [*self.tests, self.tests[0]]]:
            self.assertEqual(proposed(tests, [self.file], 1), tests)

    def test_regressions_shared_changes_and_incomplete_lists_keep_everything(self):
        for path in ["src/features/genomes/index.ts", "src/features/feature.ts",
                     "src/data/ancientGenomes.ts", "src/explore/subjects.ts", "src/ui/mobileSheet.ts",
                     "public/data/genomes/aadr.json", "e2e/genomes.spec.ts", "e2e/support.ts",
                     "e2e/perf/../support.ts", "new-folder/new-file.ts"]:
            change = dict(self.file, filename=path)
            self.assertEqual(proposed(self.tests, [self.file, change], 2), self.tests)
        for files, expected in [([], 0), ([self.file], 2), ([self.file], None), ([self.file] * 2, 2),
                                ([dict(self.file, status="renamed")], 1),
                                ([dict(self.file, previous_filename="app.ts")], 1)]:
            self.assertEqual(proposed(self.tests, files, expected), self.tests)

    def test_a_candidate_retry_is_a_miss_and_the_saved_work_includes_both_attempts(self):
        rows = [{**t, "expectedStatus": "passed", "outcome": "expected", "durationMs": 1000,
                 "attempts": [{"status": "passed"}],
                 "title": "desktop › genomes.spec.ts › " + t["titles"][0]} for t in self.tests]
        rows[0].update(outcome="flaky", durationMs=3000, attempts=[{"status": "failed"}, {"status": "passed"}])
        reports = [{"schemaVersion": 1, "runId": "123", "platform": "linux", "runAttempt": "1",
                    "workers": 2, "commit": "merge", "status": "passed", "tests": rows, "partition": 1}]
        diff = {"parents": [{}, {}], "sha": "merge", "files": [self.file]}
        result = replay(reports, diff, self.tests, 1)
        self.assertEqual(result["omitted"], 4)
        self.assertEqual(result["avoidedMs"], 6000)
        self.assertEqual(result["missed"], [rows[0]["title"]])
        self.assertEqual(replay(reports, {**diff, "sha": "changed"}, self.tests, 1)["omitted"], 0)
        with self.assertRaises(ValueError):
            replay(reports, diff, self.tests)
