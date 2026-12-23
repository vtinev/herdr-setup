"""Check that installing twice preserves existing shortcuts and adds only free keys."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Install(unittest.TestCase):
    def test_merge(self):
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp) / 'herdr-app'
            home.mkdir()
            path = home / 'keys.json'
            layout = "layout:amber-phosphor"
            path.write_text(json.dumps({"global":{"f6":"app.help"}, "terminal":{"ctrl-shift-d":"terminal"},
                                        layout:{"shift-f6":"tab.prev"}}))
            results = []
            for _ in range(2):
                subprocess.run([sys.executable, ROOT / "restore.py", home], check=True, capture_output=True)
                results.append(json.loads(path.read_text()))
            self.assertEqual(*results)
            bindings = results[0][layout]
            self.assertNotIn("f6", bindings)
            self.assertNotIn("ctrl-shift-d", bindings)
            self.assertEqual(bindings["shift-f6"],"tab.prev")
            self.assertEqual(bindings["ctrl-shift-j"],"tabs-plus.attention")
            self.assertTrue((home / "mods/agent-overview/keyboard.js").exists())


if __name__ == "__main__":
    unittest.main()
