"""Restore the Windows Herdr Desktop profile from WSL."""
import argparse
import json
import shutil
import tempfile
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("destination", type=Path, help="Windows user's .config/herdr-app directory")
parser.add_argument("--memex-bin", default=str(Path.home() / ".local/bin/memex"))
parser.add_argument("--node", help="absolute Windows path to node.exe for Insights")
args = parser.parse_args()
source = Path(__file__).resolve().parent / "herdr-app"
dest = args.destination.expanduser().resolve()
if dest.name != "herdr-app" or dest == source or source in dest.parents:
    parser.error("Choose a separate destination directory named herdr-app.")
dest.parent.mkdir(parents=True, exist_ok=True)
state = dest / "shared.json"
prefs = json.loads(state.read_text(encoding="utf-8-sig")) if state.exists() else {}
prefs.update(json.loads((source / "shared.json").read_text()))
if dest.exists():
    backup = Path(tempfile.mkdtemp(prefix="herdr-backup-", dir=dest.parent))
    shutil.copytree(dest, backup / "herdr-app", ignore=shutil.ignore_patterns("herdr-app.sock"))
    print(f"Previous profile saved in {backup}")
shutil.copytree(source, dest, dirs_exist_ok=True)
state.write_text(json.dumps(prefs, ensure_ascii=False, indent=2), encoding="utf-8")
memex = dest / "mods/memex/main.js"
memex.write_text(memex.read_text(encoding="utf-8").replace('const MEMEX_BIN = "memex";',
    f"const MEMEX_BIN = {json.dumps(args.memex_bin)};"), encoding="utf-8")
if args.node:
    (dest / "mods/insights/runtime.json").write_text(json.dumps({"node": args.node}), encoding="utf-8")
print(f"Restored Herdr profile to {dest}")
