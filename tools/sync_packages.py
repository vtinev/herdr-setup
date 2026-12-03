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
    "agent-family": ["agent-family"],
    "project-logos": ["project-logos"],
    "pane-plus": ["pane-plus"],
    "toolbar": ["tabs-plus", "tools-menu", "status-plus", "memex", "plan-quotas"],
}


def same(a, b):
    files = lambda d: sorted(p.relative_to(d) for p in d.rglob("*") if p.is_file())
    return b.is_dir() and files(a) == files(b) and all(
        filecmp.cmp(a / f, b / f, shallow=False) for f in files(a))


bad = []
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
keys = ROOT / "packages/toolbar/keys.json"
if "--check" not in sys.argv:
    shutil.copy2(ROOT / "herdr-app/keys.json", keys)
if not keys.is_file() or json.loads(keys.read_text()) != json.loads((ROOT / "herdr-app/keys.json").read_text()):
    bad.append(str(keys))
print("\n".join(bad) if bad else "packages in sync")
sys.exit(bool(bad))
