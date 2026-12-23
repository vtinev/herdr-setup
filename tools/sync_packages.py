#!/usr/bin/env python3
"""Copy herdr-app/mods into the standalone packages/ folders. --check only compares."""
import filecmp
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PACKAGES = {
    "session-reader": ["memex"],
    "plan-quotas": ["plan-quotas"],
    "agent-family": ["agent-family", "agent-overview"],
    "project-logos": ["project-logos"],
    "pane-plus": ["pane-plus"],
    "open-outside": ["open-outside"],
    "system-load": ["system-load"],
    "toolbar": ["tabs-plus", "tools-menu", "agent-overview", "status-plus", "memex", "plan-quotas"],
}


def same(a, b):
    files = lambda d: sorted(p.relative_to(d) for p in d.rglob("*") if p.is_file())
    return b.is_dir() and files(a) == files(b) and all(
        filecmp.cmp(a / f, b / f, shallow=False) for f in files(a))


bad = []
# Each Herdr mod loads only its own files. Keep the keyboard helper identical.
for mod in ("tabs-plus", "tools-menu", "project-logos", "agent-family", "agent-overview", "memex", "plan-quotas"):
    helper = ROOT / "tools/keyboard.js"
    target = ROOT / "herdr-app/mods" / mod / "keyboard.js"
    if "--check" not in sys.argv:
        shutil.copyfile(helper, target)
    if not target.is_file() or not filecmp.cmp(helper, target, shallow=False):
        bad.append(str(target))

for package, mods in PACKAGES.items():
    folder = ROOT / "packages" / package
    for mod in mods:
        src, dst = ROOT / "herdr-app/mods" / mod, folder / "mods" / mod
        if "--check" not in sys.argv:
            shutil.rmtree(dst, ignore_errors=True)
            shutil.copytree(src, dst)
        if not same(src, dst):
            bad.append(str(dst))
    bad += [str(folder / f) for f in ("RECIPE.md", "preview.png") if not (folder / f).is_file()]
# Each addon gets only the shortcuts that belong to it.
shortcuts = json.loads((ROOT / "herdr-app/keys.json").read_text())["global"]
for package, owns in {"toolbar": "status-plus.", "open-outside": "mod.open:open-outside"}.items():
    keys, want = ROOT / "packages" / package / "keys.json", {"global": {k: v for k, v in shortcuts.items() if v.startswith(owns)}}
    if "--check" not in sys.argv:
        keys.write_text(json.dumps(want, indent=2) + "\n")
    if not keys.is_file() or json.loads(keys.read_text()) != want:
        bad.append(str(keys))
print("\n".join(bad) if bad else "packages in sync")
sys.exit(bool(bad))
