import json
import unittest
import os
import tempfile
from pathlib import Path
from unittest.mock import patch
from ci_scope import already_tested, batch, full, pushed, select, validate, BROWSERS, JOBS, JOB_IDS, main


def plan(*paths):
    return select([{"filename": path} for path in paths], len(paths))


def needs(selected):
    return {"changes": {"result": "success", "outputs": {"plan": json.dumps(selected)}},
            **{job_id: {"result": "success" if enabled else "skipped"}
               for job, enabled in selected.items() for job_id in JOB_IDS.get(job, (job,))}}


class ScopeTest(unittest.TestCase):
    def test_docs_python_and_independent_plates(self):
        for paths, wanted in [(["README.md", "e2e/ACCEPTANCE.md"], {"docs"}),
                              (["data-pipeline/src/x.py"], {"pipeline"}),
                              (["data-pipeline/plates/uv.lock"], {"plates"}),
                              (["data-pipeline/tests/x.py", "docs/README.md"], {"pipeline", "docs"}),
                              (["data-pipeline/uv.lock", "data-pipeline/plates/pyproject.toml"], {"pipeline", "plates"})]:
            with self.subTest(paths=paths):
                selected = plan(*paths)
                self.assertEqual({job for job, enabled in selected.items() if enabled}, wanted)
                validate(needs(selected))

    def test_shared_inputs_runtime_markdown_unknown_and_incomplete_are_full(self):
        for path in ["public/skycultures/greek_almagest/description.md", "public/data/x.json",
                     "src/app.ts", "src/features/iceAges/README.md", "pnpm-lock.yaml", "package.json",
                     "vite.config.ts", ".nvmrc", ".github/workflows/ci.yml", ".github/scripts/ci_scope.py",
                     "data-pipeline/tests/fixtures/data.json", "data-pipeline/README.md", "unknown.xyz"]:
            self.assertEqual(plan("README.md", path), full(), path)
        self.assertEqual(select([], 0), full())
        self.assertEqual(select([{"filename": "README.md"}], 2), full())
        self.assertEqual(select([{"filename": "README.md"}], None), full())
        self.assertEqual(select([{"filename": "README.md", "previous_filename": "src/app.ts"}], 1), full())

    def planned(self, event, ref='refs/heads/main', get=RuntimeError):
        """The plan main() writes for an event, with GitHub answering ``get`` (by default, failing)."""
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / 'event.json'
            output = Path(directory) / 'output'
            source.write_text(json.dumps({'pull_request': {'number': 1, 'changed_files': 1}}))
            env = {'GITHUB_EVENT_NAME': event, 'GITHUB_EVENT_PATH': str(source), 'GITHUB_REF': ref,
                   'GITHUB_SHA': 'abc', 'GITHUB_OUTPUT': str(output), 'GITHUB_REPOSITORY': 'owner/repo',
                   'GH_TOKEN': 'test'}
            with patch.dict(os.environ, env), patch('ci_scope.get', side_effect=get):
                main()
            values = dict(line.split('=', 1) for line in output.read_text().splitlines())
            return json.loads(values['plan'])

    def test_api_failures_and_unknown_events_use_full_plan(self):
        for event in ['pull_request', 'merge_group']:
            self.assertEqual(self.planned(event), full(), event)

    def test_a_push_to_main_runs_all_but_the_browsers(self):
        plan = self.planned('push')
        self.assertEqual(plan, pushed())
        self.assertEqual({job for job in JOBS if full()[job] and not plan[job]}, set(BROWSERS))
        validate(needs(plan))

    def test_a_batch_runs_the_browsers_once_for_each_commit(self):
        def runs(*found):
            return lambda path, token: {"workflow_runs": [{"head_sha": sha, "conclusion": end} for sha, end in found]}

        for found, tested in [([], False), ([("abc", None)], False), ([("abc", "cancelled")], False),
                              ([("abc", "timed_out")], False), ([("older", "success")], False),
                              ([("abc", None), ("abc", "success")], True), ([("abc", "failure")], True)]:
            with self.subTest(found=found):
                self.assertEqual(self.planned('schedule', get=runs(*found)), batch(tested))
        # When GitHub cannot say, test again.
        self.assertEqual(self.planned('schedule'), batch(False))
        self.assertEqual({job for job, on in batch(False).items() if on}, set(BROWSERS))
        with patch('ci_scope.get', side_effect=runs()) as asked:
            already_tested('owner/repo', 'abc', 'test')
        self.assertIn('event=schedule&head_sha=abc', asked.call_args.args[0])

    def test_a_batch_by_hand_skips_the_fast_checks_only_on_main(self):
        self.assertEqual(self.planned('workflow_dispatch'), batch(False))
        # CI OK is what a pull request needs to merge: on its branch, a batch must run everything.
        self.assertEqual(self.planned('workflow_dispatch', ref='refs/heads/feature'), full())

    def test_only_a_scheduled_batch_may_have_nothing_to_do(self):
        nothing = needs(batch(True))
        validate(nothing, idle=True)
        with self.assertRaises(ValueError):
            validate(nothing)
        for event, passes in [('schedule', True), ('push', False), ('pull_request', False), ('workflow_dispatch', False)]:
            env = {'GITHUB_EVENT_NAME': event, 'NEEDS': json.dumps(nothing)}
            with self.subTest(event=event), patch.dict(os.environ, env), patch('sys.argv', ['ci_scope.py', '--gate']):
                if passes:
                    main()
                else:
                    with self.assertRaises(ValueError):
                        main()
        # An idle batch still fails if the selection did, or if a job it left out went wrong.
        for job, result in [('changes', 'failure'), ('web', 'failure')]:
            broken = needs(batch(True))
            broken[job]['result'] = result
            with self.assertRaises(ValueError):
                validate(broken, idle=True)

    def test_gate_checks_every_selection_and_rejects_unexpected_skips(self):
        # Every combination: a selected job cannot silently be skipped, failed or cancelled.
        for bits in range(1, 1 << len(JOBS)):
            selected = {job: bool(bits & (1 << i)) for i, job in enumerate(JOBS)}
            validate(needs(selected))
            for job, enabled in selected.items():
                if enabled:
                    for job_id in JOB_IDS[job]:
                        for outcome in ["skipped", "failure", "cancelled"]:
                            result = needs(selected)
                            result[job_id]["result"] = outcome
                            with self.assertRaises(ValueError):
                                validate(result)

    def test_failed_selection_missing_jobs_and_malformed_plan_cannot_pass(self):
        result = needs(full())
        result["changes"]["result"] = "failure"
        with self.assertRaises(ValueError):
            validate(result)
        result = needs(full())
        del result["e2e"]
        with self.assertRaises(ValueError):
            validate(result)
        for selected in [{}, dict.fromkeys(JOBS, False), {**full(), "web": "false"}]:
            with self.assertRaises(ValueError):
                validate(needs(selected))
        # Web is two jobs: its coverage job missing fails the gate too (#1427).
        result = needs(full())
        del result["coverage"]
        with self.assertRaises(ValueError):
            validate(result)
        result = needs(plan("README.md"))
        result["e2e"]["result"] = "cancelled"
        with self.assertRaises(ValueError):
            validate(result)


if __name__ == "__main__":
    unittest.main()
