"""No release, cache access or production requests in these examples."""
import unittest
from unittest.mock import Mock

from deploy_recovery import EDGE, ORIGIN, SMOKE, URL, VERSION, recovery


def at(second):
    return f"2026-12-21T10:10:{second:02d}Z"


def deploy(number, sha="a", event="workflow_dispatch", result="success"):
    return {"id": number, "workflow_id": 20, "run_attempt": 1, "created_at": at(number),
            "head_sha": sha, "event": event, "head_branch": "main", "conclusion": result}


def step(name, result="success"):
    return {"name": name, "conclusion": result, "started_at": at(5), "completed_at": at(35)}


def repair(name=ORIGIN, result="failure"):
    return {"name": "Repair empty files", "steps": [step(name, result)]}


def smoke(version="success", status="success"):
    return [{"name": "Build site", "created_at": at(10), "started_at": at(15)},
            {"name": "Verify live site / Browser checks (live, smoke)", "conclusion": status,
             "steps": [step(VERSION, version), step(SMOKE, status)]}]


class RecoveryTest(unittest.TestCase):
    original = deploy(1, event="push", result="failure")
    response = f"{at(6)} {URL}7\n"

    def test_concurrent_push_is_not_the_dispatched_repair(self):
        load = Mock(return_value=(deploy(7, sha="b"), smoke()))
        result = recovery(self.original, [repair()], self.response, load)
        load.assert_called_once_with(7, 1)
        self.assertEqual(result["outcome"], "superseded")
        self.assertIsNone(result["original"]["verifiedAt"])
        self.assertEqual(result["replacement"]["servedSha"], "b")
        self.assertEqual(result["replacement"]["untilBuildCreatedSeconds"], 3)
        self.assertEqual(result["replacement"]["buildQueueSeconds"], 5)
        self.assertEqual(result["replacement"]["buildStartToSmokeEndSeconds"], 20)
        self.assertEqual(result["requestToVerificationSeconds"], 30)
        self.assertEqual(result["originalToVerificationSeconds"], 34)

    def test_skipped_version_or_failed_smoke_cannot_verify_the_release(self):
        for jobs in [smoke("skipped"), smoke(status="failure")]:
            result = recovery(self.original, [repair()], self.response,
                              lambda *_: (deploy(7, result="failure"), jobs))
            self.assertEqual(result["outcome"], "verification failed")
            self.assertIsNone(result["requestToVerificationSeconds"])

    def test_replacement_must_be_the_matching_dispatch(self):
        for other in [None, (deploy(7, event="push"), smoke()), (deploy(9), smoke())]:
            result = recovery(self.original, [repair()], self.response, lambda *_: other)
            self.assertEqual(result["outcome"], "unknown")
        verified = recovery(self.original, [repair()], self.response, lambda *_: (deploy(7), smoke()))
        self.assertEqual(verified["outcome"], "original verified")

    def test_no_guess_from_failed_dispatch_missing_or_ambiguous_log(self):
        load = Mock()
        for log, expected in [("could not create workflow dispatch event", "dispatch failed"),
                              ("", "dispatch unconfirmed"), (self.response * 2, "dispatch unconfirmed")]:
            result = recovery(self.original, [repair()], log, load)
            self.assertEqual(result["dispatch"], expected)
            self.assertIsNone(result["originalToVerificationSeconds"])
        load.assert_not_called()

    def test_edge_only_repair_needs_no_second_run(self):
        load = Mock()
        jobs = [repair(EDGE, "success"), *smoke()]
        result = recovery(deploy(1, event="push"), jobs, "", load)
        self.assertEqual(result["dispatch"], "edge only")
        self.assertEqual(result["outcome"], "original verified")
        self.assertEqual(result["original"]["servedSha"], "a")
        load.assert_not_called()
