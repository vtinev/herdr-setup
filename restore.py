#!/usr/bin/env python3
"""Install the Amber Phosphor layout, themes, and custom mods into a Herdr Desktop profile."""
import argparse
import json
import shutil
import tempfile
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "destination",
    nargs="?",
    type=Path,
    default=Path.home() / ".config" / "herdr-app",
    help="Target .config/herdr-app directory (defaults to ~/.config/herdr-app; pass /mnt/c/Users/YOU/.config/herdr-app from WSL)",
)
parser.add_argument("--memex-bin", help="Custom path to the memex CLI binary (stored in shared.json as memex.bin)")
parser.add_argument("--wsl-distro", help="Optional WSL distro name for Windows fallback (e.g. Debian, Ubuntu)")
parser.add_argument("--keep-settings", action="store_true", help="Do not overwrite existing settings.json")
parser.add_argument("--no-switch-layout", action="store_true", help="Keep current active layout in shared.json")
args = parser.parse_args()

source = Path(__file__).resolve().parent / "herdr-app"
dest = args.destination.expanduser().resolve()
if dest.name != "herdr-app" or dest == source or source in dest.parents:
    parser.error("Destination must be a separate directory named herdr-app.")

dest.mkdir(parents=True, exist_ok=True)
backup = Path(tempfile.mkdtemp(prefix="herdr-backup-", dir=dest.parent))
backed_up = False


def save_backup(rel: Path):
    global backed_up
    target = dest / rel
    if target.exists():
        out = backup / "herdr-app" / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        if target.is_dir():
            shutil.copytree(target, out, dirs_exist_ok=True)
        else:
            shutil.copy2(target, out)
        backed_up = True


for subdir in ("layouts", "themes", "mods"):
    src_dir = source / subdir
    if not src_dir.exists():
        continue
    for item in src_dir.iterdir():
        rel = Path(subdir) / item.name
        save_backup(rel)
        target = dest / rel
        if item.is_dir():
            shutil.copytree(item, target, dirs_exist_ok=True)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(item, target)

if not args.keep_settings:
    save_backup(Path("settings.json"))
    shutil.copy2(source / "settings.json", dest / "settings.json")

# Merge keys.json non-destructively (do not overwrite existing user bindings)
keys_src_path = source / "keys.json"
if keys_src_path.exists():
    keys_dest_path = dest / "keys.json"
    save_backup(Path("keys.json"))
    existing_keys = json.loads(keys_dest_path.read_text(encoding="utf-8-sig")) if keys_dest_path.exists() else {}
    src_keys = json.loads(keys_src_path.read_text(encoding="utf-8"))
    for section, bindings in src_keys.items():
        sec = existing_keys.setdefault(section, {})
        for k, v in bindings.items():
            if section.startswith("layout:") and any(k in existing_keys.get(s, {}) for s in ("global", "terminal")):
                continue
            sec.setdefault(k, v)
    keys_dest_path.write_text(json.dumps(existing_keys, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# Merge programs.json non-destructively
prog_path = dest / "programs.json"
save_backup(Path("programs.json"))
existing_progs = json.loads(prog_path.read_text(encoding="utf-8-sig")) if prog_path.exists() else {}
src_progs = json.loads((source / "programs.json").read_text(encoding="utf-8"))
existing_progs.setdefault("programs", {}).update(src_progs.get("programs", {}))
prog_path.write_text(json.dumps(existing_progs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# Merge shared.json non-destructively
state_path = dest / "shared.json"
save_backup(Path("shared.json"))
prefs = json.loads(state_path.read_text(encoding="utf-8-sig")) if state_path.exists() else {}
src_prefs = json.loads((source / "shared.json").read_text(encoding="utf-8"))
if args.no_switch_layout and "layout" in prefs:
    src_prefs.pop("layout", None)
prefs.update(src_prefs)
if args.memex_bin:
    prefs["memex.bin"] = args.memex_bin
if args.wsl_distro:
    prefs["memex.wslDistro"] = args.wsl_distro
    prefs["plan-quotas.wslDistro"] = args.wsl_distro
    prefs["agents-plus.wslDistro"] = args.wsl_distro
state_path.write_text(json.dumps(prefs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if backed_up:
    print(f"Backed up overwritten files to {backup}")
else:
    shutil.rmtree(backup, ignore_errors=True)
print(f"Installed Amber Phosphor layout, themes, and 11 mods to {dest}")
