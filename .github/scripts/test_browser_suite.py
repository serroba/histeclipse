import unittest
from unittest.mock import patch

import browser_suite as suite


class BrowserSuiteTests(unittest.TestCase):
    @patch.dict("os.environ", {"BASE_URL": "https://example.org", "E2E_SCOPE": "acceptance",
                               "ENSO_LIVE": "1", "CURRENTS_LIVE": "1", "RELIEF_LIVE": "1"})
    def test_partition(self):
        smoke, env = suite.plan("smoke")
        self.assertEqual(env["BASE_URL"], suite.SITE)
        self.assertEqual(smoke[-2:], ["--grep", "@live"])
        self.assertNotIn("E2E_SCOPE", env)
        for i in range(1, 9):
            args, env = suite.plan(str(i))
            self.assertEqual(args[-3:], ["--grep-invert", "@live", f"--shard={i}/8"])
            for key in ("BASE_URL", "E2E_SCOPE", "ENSO_LIVE", "CURRENTS_LIVE", "RELIEF_LIVE"):
                self.assertNotIn(key, env)

    def test_unknown_partition_is_never_a_full_run(self):
        for value in ("", "0", "9", "01", "--debug"):
            with self.assertRaises(ValueError):
                suite.plan(value)

    def test_explicit_full_runs(self):
        for part in suite.LOCAL:
            args, env = suite.plan(part, "full-local")
            self.assertNotIn("BASE_URL", env)
            self.assertNotIn("--grep-invert", args)
            live, env = suite.plan(part, "full-production")
            self.assertEqual(args, live)
            self.assertEqual(env["BASE_URL"], suite.SITE)

    def test_target_is_one_literal_spec(self):
        args, env = suite.plan("target", "targeted", "e2e/impacts.spec.ts:308", "mobile")
        self.assertEqual(args[-3:], [r"/e2e/impacts\.spec\.ts$:308", "--project", "mobile"])
        self.assertNotIn("BASE_URL", env)
        _, env = suite.plan("target", "targeted-live", "smoke.spec.ts")
        self.assertEqual(env["BASE_URL"], suite.SITE)

    def test_bad_inputs_fail_closed(self):
        for target in ("", "../smoke.spec.ts", ".*", "smoke.spec.ts:0", "--debug",
                       "smoke.spec.ts:1 --grep .*", "missing.spec.ts", "smoke.spec.ts:"):
            with self.assertRaises(ValueError):
                suite.plan("target", "targeted-live", target)
        for values in (("1", "targeted"), ("1", "unknown"), ("target", "full-production"),
                       ("smoke", "smoke", "smoke.spec.ts"), ("target", "targeted", "smoke.spec.ts", "*")):
            with self.assertRaises(ValueError):
                suite.plan(*values)
