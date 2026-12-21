import io
import json
import unittest
from pathlib import Path
from unittest.mock import patch

import pipeline_telemetry as telemetry

START = "2026-01-01T00:00:00Z"
END = "2026-01-01T00:00:10Z"
RUN = {
    "id": 42,
    "name": "CI",
    "head_sha": "abc",
    "event": "pull_request",
    "run_attempt": 2,
    "created_at": "2025-12-01T00:00:00Z",
    "run_started_at": START,
    "updated_at": END,
    "html_url": "https://github.com/example/repo/actions/runs/42",
    "conclusion": "failure",
}


def fields(span):
    return {
        item["key"]: next(iter(item["value"].values())) for item in span["attributes"]
    }


class PipelineTests(unittest.TestCase):
    def test_failed_retry_and_instant_failure(self):
        job = {
            "name": "Acceptance",
            "started_at": START,
            "completed_at": END,
            "conclusion": "failure",
        }
        step = {
            "name": "Run echo private",
            "number": 1,
            "started_at": END,
            "completed_at": END,
        }
        job["steps"] = [
            dict(step, conclusion="success"),
            dict(step, conclusion="failure"),
        ]
        data = telemetry.payload("example/repo", RUN, [job, {"conclusion": "skipped"}])
        self.assertNotIn("private", json.dumps(data))
        resource = data["resourceSpans"][0]
        self.assertEqual(fields(resource["resource"])["service.version"], "abc")
        root, child, failed = resource["scopeSpans"][0]["spans"]
        self.assertEqual(
            int(root["endTimeUnixNano"]) - int(root["startTimeUnixNano"]), 10**10
        )
        self.assertEqual(fields(root)["ci.jobs"], "1")
        self.assertEqual(child["parentSpanId"], root["spanId"])
        self.assertEqual(failed["parentSpanId"], child["spanId"])
        self.assertEqual(failed["traceId"], root["traceId"])
        self.assertEqual(failed["status"]["code"], 2)

    def test_workflow_wait_and_each_runner_queue_are_separate(self):
        job = {
            "name": "Select CI jobs",
            "created_at": "2026-01-01T00:00:03Z",
            "started_at": "2026-01-01T00:00:05Z",
            "completed_at": END,
            "runner_name": "ephemeral",
            "labels": ["ubuntu-slim"],
            "conclusion": "success",
            "steps": [
                {
                    "name": "Select",
                    "number": 1,
                    "started_at": START,
                    "completed_at": END,
                    "conclusion": "success",
                }
            ],
        }
        gate = dict(job, name="CI OK", created_at=END, started_at=END, steps=[])
        data = telemetry.payload("example/repo", RUN, [gate, job])
        root, last, first, step = data["resourceSpans"][0]["scopeSpans"][0]["spans"]
        self.assertEqual(fields(root)["ci.first_job.created_ms"], "3000")
        self.assertEqual(fields(root)["ci.first_job.delay_ms"], "5000")
        self.assertEqual(fields(first)["ci.job.queue_ms"], "2000")
        self.assertEqual(fields(first)["ci.runner.labels"], "ubuntu-slim")
        self.assertEqual(fields(last)["ci.job.queue_ms"], "0")
        self.assertNotIn("ci.job.queue_ms", fields(step))

    def test_no_queue_sample_without_runner_or_valid_timestamps(self):
        job = {
            "name": "Build",
            "created_at": START,
            "started_at": START,
            "completed_at": END,
            "conclusion": "cancelled",
        }
        invalid = dict(job, runner_name="host", created_at=END)
        data = telemetry.payload("example/repo", RUN, [job, invalid])
        for span in data["resourceSpans"][0]["scopeSpans"][0]["spans"]:
            self.assertNotIn("ci.job.queue_ms", fields(span))

    def test_cancelled_before_first_job(self):
        data = telemetry.payload(
            "example/repo", dict(RUN, conclusion="cancelled", run_attempt=1), []
        )
        (root,) = data["resourceSpans"][0]["scopeSpans"][0]["spans"]
        self.assertEqual(fields(root)["ci.result"], "cancelled")
        self.assertNotIn("ci.first_job.delay_ms", fields(root))

    def test_fetch_only_triggering_attempt(self):
        pages = [
            io.BytesIO(json.dumps({"jobs": [i], "total_count": 2}).encode())
            for i in (1, 2)
        ]
        with patch.object(telemetry, "urlopen", side_effect=pages) as fetch:
            self.assertEqual(telemetry.fetch_jobs("example/repo", RUN, "token"), [1, 2])
        self.assertTrue(
            fetch.call_args.args[0].full_url.endswith(
                "/42/attempts/2/jobs?per_page=100&page=2"
            )
        )

    def test_workflow_coverage(self):
        directory = Path(__file__).resolve().parents[1] / "workflows"
        reporter = directory / "telemetry.yml"
        triggers = (
            reporter.read_text()
            .split("    workflows:\n")[1]
            .split("    types:")[0]
            .splitlines()
        )
        for workflow in directory.glob("*.y*ml"):
            name = next(
                line[6:]
                for line in workflow.read_text().splitlines()
                if line.startswith("name: ")
            )
            self.assertEqual(
                f"      - {name}" in triggers, workflow != reporter, workflow.name
            )
