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
