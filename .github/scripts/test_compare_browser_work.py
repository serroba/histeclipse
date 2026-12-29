"""Offline pilot comparisons from tiny two-shard workflow downloads."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from ci_metrics import GPU_JOB
from compare_browser_work import Cohort, compare, work


def case(ms, name="gases", project="desktop", file="air.spec.ts", retry=False):
    attempts = [{"status": "passed", "durationMs": ms, "retry": int(retry)}]
    if retry:
        attempts.insert(0, {"status": "failed", "durationMs": 11000, "retry": 0})
    return {"project": project, "file": file, "title": f"{project} › {file} › context › {name}",
            "expectedStatus": "passed", "outcome": "flaky" if retry else "expected", "attempts": attempts}


def write(path, value):
    path.write_text(json.dumps(value))


class CompareTest(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)

    def run_dir(self, number, *cases, event="pull_request"):
        folder = self.root / str(number)
        folder.mkdir()
        if event:
            write(folder / "meta.json", {"id": number, "event": event, "run_attempt": 1,
                                        "created_at": "2026-12-10T00:00:00Z", "conclusion": "success"})
        names = [f"End-to-end (balanced acceptance, {i}/2)" for i in (1, 2)] + [GPU_JOB, "CI OK"]
        jobs = [{"name": name, "run_id": number, "run_attempt": 1, "conclusion": "success",
                 "started_at": "2026-12-10T00:00:10Z", "completed_at": "2026-12-10T00:01:10Z"}
                for name in names]
        write(folder / "jobs.json", {"total_count": len(jobs), "jobs": jobs})
        for i, tests in enumerate([cases, [case(5000, file="climateFutures.spec.ts")]], 1):
            path = folder / f"timings-ci-{i}"
            path.mkdir()
            write(path / "timings.json", {"runId": str(number), "partition": i, "schemaVersion": 1,
                  "platform": "linux", "status": "passed", "workers": 2, "runAttempt": "1",
                  "commit": "merge", "tests": tests})
        return folder

    def test_sum_unrounded_medians_separately_by_device_ignore_line_numbers_and_retries(self):
        before = [self.run_dir(i, dict(case(ms), line=i), case(1000, project="mobile"),
                               case(32000, file="other.spec.ts")) for i, ms in enumerate([1000, 1051, 8500], 1)]
        after = [self.run_dir(i, case(200, retry=i == 4), case(500, project="mobile"),
                              case(25000, file="other.spec.ts")) for i in (4, 5)]
        result = compare(Cohort(before, 2), Cohort(after, 2))
        self.assertEqual(result["pilots"]["beforeSeconds"], 7.051)
        self.assertEqual(result["pilots"]["afterSeconds"], 5.7)
        self.assertEqual(result["goalSeconds"], 4.9357)
        self.assertEqual(result["pilots"]["reductionPercent"], 19.16)
        self.assertEqual(result["bySpecAndProject"]["air.spec.ts/mobile"]["reductionPercent"], 50)
        self.assertIn("other.spec.ts", result["otherExpensiveCases"][0]["case"])
        row = result["after"]["runs"][0]
        self.assertEqual((row["retries"], row["retrySeconds"]), (1, 0.2))
        self.assertEqual(row["pilots"]["attemptMinutes"], round(16.7 / 60, 3))
        self.assertEqual((row["queueSeconds"], row["ciOkSeconds"]), (10, 60))
        self.assertEqual((row["browserRunnerMinutes"], row["requiredRunnerMinutes"]), (3, 4))
        self.assertEqual(result["status"], "preliminary")

    def test_changed_selection_and_missing_clean_attempts_are_never_savings(self):
        before = self.run_dir(1, case(99000, "old"), case(40000), case(2000, "partial"))
        after = [self.run_dir(2, case(400, "new"), case(500, retry=True), case(100, "partial")),
                 self.run_dir(3, case(400, "new"), case(300, retry=True), event=None)]
        result = compare(Cohort([before], 2), Cohort(after, 2))
        self.assertEqual(result["pilots"], {"matched": 1, "added": 1, "removed": 1, "missing": 2,
                         "beforeSeconds": 5, "afterSeconds": 5, "reductionPercent": 0})
        self.assertIsNone(result["bySpecAndProject"]["air.spec.ts/desktop"]["reductionPercent"])
        self.assertIsNone(result["after"]["medians"]["queueSeconds"])
        self.assertEqual(result["postPrRuns"], 1)

    def test_duplicate_runs_incomplete_partitions_and_wrong_jobs_are_rejected(self):
        folder = self.run_dir(1, case(500))
        data = Cohort([folder], 2)
        with self.assertRaisesRegex(ValueError, "distinct"):
            compare(data, data)
        with self.assertRaisesRegex(ValueError, "partition"):
            Cohort([folder], 3)
        write(folder / "jobs.json", json.loads((self.run_dir(2, case(500)) / "jobs.json").read_text()))
        with self.assertRaisesRegex(ValueError, "jobs"):
            Cohort([folder], 2)

    def test_incomplete_attempts_cannot_count_as_free_passes(self):
        for i, field in enumerate(["durationMs", "retry"]):
            test = case(100)
            del test["attempts"][0][field]
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, "Invalid attempt"):
                Cohort([self.run_dir(i, test)], 2)

    def test_skips_have_no_median_and_do_not_reduce_the_pilot_sum(self):
        skipped = dict(case(0), attempts=[], outcome="skipped")
        before = Cohort([self.run_dir(1, case(80000))], 2)
        result = compare(before, Cohort([self.run_dir(2, skipped)], 2))
        self.assertEqual(result["pilots"]["missing"], 1)
        self.assertIsNone(result["pilotCases"][0]["after"]["medianSeconds"])
        self.assertEqual(result["pilots"]["reductionPercent"], 0)

    def test_discovery_and_timing_must_agree_if_both_are_present(self):
        folder = self.run_dir(1, case(500))
        write(folder / "timings-ci-1/timings-list.json", {"revision": "merge", "tests": [
            {"file": "air.spec.ts", "project": "desktop", "titles": ["different"]}]})
        with self.assertRaisesRegex(ValueError, "discovery"):
            Cohort([folder], 2)

    def test_navigation_counts_require_every_attempt_including_retries(self):
        retried = case(500, retry=True)
        self.assertIsNone(work([retried])["navigations"])
        retried["attempts"][0]["phases"] = {"navigations": 2}
        self.assertIsNone(work([retried])["navigations"])
        retried["attempts"][1]["phases"] = {"navigations": 1}
        self.assertEqual(work([retried])["navigations"], 3)

    def test_thirty_distinct_pr_runs_still_need_review(self):
        before = Cohort([self.run_dir(1, case(80000))], 2)
        runs = [self.run_dir(i, case(1000)) for i in range(2, 32)]
        self.assertEqual(compare(before, Cohort(runs[:-1], 2))["status"], "preliminary")
        self.assertEqual(compare(before, Cohort(runs, 2))["status"], "review representativeness")
        mixed = [*runs[:-1], self.run_dir(32, case(1000), event="push")]
        self.assertEqual(compare(before, Cohort(mixed, 2))["status"], "preliminary")


if __name__ == "__main__":
    unittest.main()
