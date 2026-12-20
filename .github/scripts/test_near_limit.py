"""The near-limit report: which tests it lists, from which runs, and how it writes them."""
import json
import tempfile
import unittest
from pathlib import Path

from near_limit import body


def test(title, ms, limit=30_000, retries=0, outcome="expected", line=7, file="a.spec.ts"):
    attempts = [{"retry": n, "status": "failed" if n < retries else "passed", "durationMs": ms}
                for n in range(retries + 1)]
    return {"title": f"mobile › {file} › {title}", "file": file, "line": line, "outcome": outcome,
            "durationMs": ms * len(attempts), "timeoutMs": limit, "attempts": attempts}


class NearLimitTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())

    def run_of(self, run_id, *tests, platform="linux", shard="1"):
        folder = self.root / str(run_id) / f"timings-ci-{shard}"
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "timings.json").write_text(
            json.dumps({"schemaVersion": 1, "platform": platform, "tests": list(tests)}))
        return self.root / str(run_id)

    def test_nothing_near_or_retried_gives_no_body(self):
        runs = [self.run_of(2, test("quick", 5_000)), self.run_of(1, test("quick", 6_000))]
        self.assertEqual(body(runs, ""), "")

    def test_the_median_first_attempt_decides_against_the_slowed_limit(self):
        runs = [self.run_of(3, test("slow walk", 25_000), test("slowed", 70_000, limit=90_000)),
                self.run_of(2, test("slow walk", 21_000), test("slowed", 50_000, limit=90_000)),
                self.run_of(1, test("slow walk", 9_000), test("slowed", 40_000, limit=90_000))]
        text = body(runs, "")
        self.assertIn("mobile › a.spec.ts:7 › slow walk | 21.0 s | 25.0 s | 30.0 s | 3 |", text)
        self.assertNotIn("slowed", text)  # 50 s of 90 s: under two thirds

    def test_a_retry_is_listed_whether_it_passed_or_not(self):
        runs = [self.run_of(3, test("flaky", 4_000, retries=1, outcome="flaky")),
                self.run_of(2, test("flaky", 4_000)),
                self.run_of(1, test("flaky", 4_000, retries=2, outcome="unexpected"))]
        text = body(runs, "https://ci/runs/")
        self.assertIn("| mobile › a.spec.ts:7 › flaky | 2 of 3 | passed on a retry |", text)
        self.assertNotIn("Near their limit", text)
        self.assertIn("[3](https://ci/runs/3), [2](https://ci/runs/2), [1](https://ci/runs/1)", text)

    def test_the_newest_run_names_the_line_and_limit(self):
        runs = [self.run_of(2, test("moved", 45_000, line=40, limit=60_000)),
                self.run_of(1, test("moved", 45_000, line=12))]
        self.assertIn("a.spec.ts:40 › moved | 45.0 s | 45.0 s | 60.0 s | 2 |", body(runs, ""))

    def test_shards_merge_and_other_platforms_and_skips_are_left_out(self):
        skipped = test("skipped", 29_000)
        skipped["attempts"] = [{"retry": 0, "status": "skipped", "durationMs": 0}]
        self.run_of(1, test("on a mac", 29_000, retries=1), platform="darwin", shard="macos-gpu")
        self.run_of(1, skipped, shard="2")
        run = self.run_of(1, test("first shard", 28_000))
        text = body([run], "")
        self.assertIn("first shard", text)
        self.assertNotIn("on a mac", text)
        self.assertNotIn("skipped", text)
        self.assertIn("over the last 1 CI runs on main (1)", text)

    def test_reports_without_limits_still_list_retries(self):
        old = test("old report", 29_000, retries=1, outcome="flaky")
        del old["timeoutMs"]
        text = body([self.run_of(1, old)], "")
        self.assertIn("### Retried (1)", text)
        self.assertNotIn("Near their limit", text)

    def test_a_run_without_reports_is_not_counted(self):
        empty = self.root / "3"
        empty.mkdir()
        runs = [empty, self.run_of(2, test("slow", 29_000))]
        self.assertIn("over the last 1 CI runs on main (2)", body(runs, ""))

    def test_titles_cannot_break_the_table_or_link(self):
        text = body([self.run_of(1, test("a | [b] `c` <d>", 29_000))], "")
        self.assertIn("a &#124; &#91;b&#93; &#96;c&#96; &#60;d&#62;", text)


if __name__ == "__main__":
    unittest.main()
