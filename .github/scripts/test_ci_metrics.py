"""Contract tests for the cohort and the distinction between latency, queue and cost."""
from pathlib import Path
import unittest
from ci_metrics import GPU_JOB, TARGET_SECONDS, comparable, measure, percentile


def job(name, start="2026-11-14T00:00:10Z", end="2026-11-14T00:02:10Z", conclusion="success"):
    return {"name": name, "started_at": start, "completed_at": end, "conclusion": conclusion}


class MetricsTest(unittest.TestCase):
    def setUp(self):
        self.run = {"id": 123, "created_at": "2026-11-14T00:00:00Z", "run_attempt": 2}
        self.jobs = [job("End-to-end (balanced acceptance, 1/2)"),
                     job("End-to-end (balanced acceptance, 2/2)"), job(GPU_JOB),
                     job("CI OK", "2026-11-14T00:02:10Z", "2026-11-14T00:02:12Z")]

    def test_parallel_work_and_reporter_do_not_become_wall_time(self):
        row = measure(self.run, self.jobs + [job("CI metrics", end=None)])
        self.assertEqual(row["wall"], 122)
        self.assertEqual(row["queue"], 10)
        self.assertEqual(row["browser_minutes"], 6)
        self.assertAlmostEqual(row["runner_minutes"], 6 + 2 / 60)
        self.assertEqual(row["attempt"], 2)
        self.assertEqual(row["acceptance_gap"], 0)
        self.assertEqual(row["job_seconds"][GPU_JOB], 120)

    def test_the_near_limit_report_still_running_keeps_the_run_in_the_cohort(self):
        row = measure(self.run, self.jobs + [job("Tests near their limit (report only)", end=None)])
        self.assertIsNotNone(row)
        self.assertEqual(row["runner_minutes"], 6 + 2 / 60)

    def test_failed_incomplete_and_old_matrices_do_not_enter_cohort(self):
        self.assertIsNone(measure(self.run, [job("CI OK")]))
        self.assertIsNone(measure(self.run, self.jobs[:-1]))
        self.assertIsNone(measure(self.run, self.jobs[:-1] + [job("CI OK", conclusion="failure")]))
        self.assertIsNone(measure(self.run, self.jobs + [job("Still running", end=None)]))

    def test_selective_runs_with_skipped_browsers_do_not_enter_full_suite_cohort(self):
        selective = [job(GPU_JOB, conclusion="skipped"),
                     job("End-to-end (balanced acceptance, 2/2)", conclusion="skipped"),
                     job("CI OK")]
        self.assertIsNone(measure(self.run, selective))

    def test_gap_uses_job_duration_and_missing_partition_is_not_comparable(self):
        rows = [job("End-to-end (balanced acceptance, 1/2)", end="2026-11-14T00:01:10Z"),
                job("End-to-end (balanced acceptance, 2/2)"), job(GPU_JOB), job("CI OK")]
        self.assertEqual(measure(self.run, rows)["acceptance_gap"], 60)
        self.assertIsNone(measure(self.run, rows[1:]))

    def test_four_shards_are_one_matrix_and_their_gap_is_the_widest(self):
        rows = [job(f"End-to-end (balanced acceptance, {shard}/4)") for shard in (1, 2, 3)]
        rows.append(job("End-to-end (balanced acceptance, 4/4)", end="2026-11-14T00:01:40Z"))
        rows += [job(GPU_JOB), job("CI OK")]
        self.assertEqual(measure(self.run, rows)["acceptance_gap"], 30)
        self.assertIsNone(measure(self.run, rows[1:]))
        mixed = rows[:3] + [job("End-to-end (balanced acceptance, 2/2)"), job(GPU_JOB), job("CI OK")]
        self.assertIsNone(measure(self.run, mixed))

    def test_only_compare_full_runs_with_the_same_matrix_size(self):
        rows = [job(f"End-to-end (balanced acceptance, {i}/14)") for i in range(1, 15)]
        current = measure(self.run, rows + [job(GPU_JOB), job("CI OK")])
        self.assertEqual(current["shards"], 14)
        previous = measure(self.run, self.jobs)
        self.assertEqual(comparable([previous], current), [])
        self.assertEqual(comparable([current, previous], None), [current])
        self.assertEqual(comparable([], None), [])

    def test_skipped_jobs_do_not_start_the_clock(self):
        skipped = job("Documentation formatting", start=self.run["created_at"], conclusion="skipped")
        self.assertEqual(measure(self.run, self.jobs + [skipped]), measure(self.run, self.jobs))

    def test_the_target_is_the_ten_minutes_the_budget_states(self):
        budget = (Path(__file__).parents[2] / "e2e/CI-BUDGET.md").read_text()
        self.assertEqual(TARGET_SECONDS, 600)
        self.assertIn("required PR checks within ten minutes", budget)

    def test_nearest_rank_small_and_full_samples(self):
        self.assertIsNone(percentile([], 0.95))
        self.assertEqual(percentile([100, 300, 200], 0.95), 300)
        self.assertEqual(percentile(list(range(1, 21)), 0.95), 19)


if __name__ == "__main__":
    unittest.main()
