import unittest
from refresh_e2e_costs import estimates, validate


def report(run, ms, flaky=False):
    return {"schemaVersion": 1, "platform": "linux", "runId": str(run), "tests": [{
        "project": "desktop", "title": "desktop › smoke.spec.ts › context › works",
        "outcome": "flaky" if flaky else "expected", "expectedStatus": "passed",
        "attempts": ([{"status": "timedOut", "durationMs": 30000}] if flaky else [])
        + [{"status": "passed", "durationMs": ms}]}]}


class RefreshTest(unittest.TestCase):
    def test_median_ignores_retries_and_preserves_nested_scenario(self):
        result = estimates([report(1, 1000), report(2, 2000), report(3, 9000), report(4, 80000, True)])
        self.assertEqual(result["scenarioCosts"], {"[desktop] › smoke.spec.ts › context › works": 2})
        self.assertEqual(result["sourceRuns"], [4, 3, 2, 1])

    def test_validate_requires_the_last_partition_even_when_all_runs_lack_it(self):
        rows = [{**report(i, 500), "runAttempt": "1", "commit": str(i), "status": "passed",
                 "partition": str(n), "workers": 2} for i in range(1, 4) for n in range(1, 4)]
        validate(rows, 3)
        for partial in [rows[:-1], rows[1:], [r for r in rows if r["partition"] != "3"], rows + rows]:
            with self.assertRaises(ValueError):
                validate(partial, 3)
        for change in [{"runAttempt": "2"}, {"status": "failed"}, {"workers": 1}, {"commit": "other"},
                       {"tests": []}]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate([{**rows[0], **change}, *rows[1:]], 3)

    def test_a_lone_retry_does_not_become_a_first_attempt(self):
        data = [report(i, 1000) for i in range(3)]
        data[0]["tests"][0]["attempts"][0]["retry"] = 1
        with self.assertRaisesRegex(ValueError, "Not enough"):
            estimates(data)

    def test_rejects_duplicate_reports_non_linux_and_insufficient_samples(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            estimates([report(1, 1000), report(1, 1000)])
        with self.assertRaisesRegex(ValueError, "Not enough"):
            estimates([report(1, 1000)])
        wrong = report(1, 1000)
        wrong["platform"] = "darwin"
        with self.assertRaisesRegex(ValueError, "Linux"):
            estimates([wrong])


if __name__ == "__main__":
    unittest.main()
