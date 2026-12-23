"""Install keyboard navigation into Herdr's files-keyboard and changes-keyboard clones."""
import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCES = {
    "files": "161493b1c0e7ca4d10de1eca1b01791f68257bcff98ebd4e8d997fce2bb026aa",
    "changes": "95ec9ceb500fb942a664215d0d41e754867bb7f5268f986552dd2ebddd20ad36",
}


def prepare(home, stage, name):
    clone = home / "mods" / (name + "-keyboard")
    meta = json.loads((clone / "mod.json").read_text())
    if meta.get("cloned_from", {}).get("name") != name:
        raise SystemExit(f"Expected a Herdr clone at {clone}")
    src = (home / "mods" / name / "main.js").read_text().replace(f"mods/{name}/", f"mods/{name}-keyboard/")
    if hashlib.sha256(src.encode()).hexdigest() != SOURCES[name]:
        raise SystemExit(f"Unsupported {name} version. Original panels left intact.")
    target = stage / clone.name
    target.mkdir()
    (target / "main.js").write_text(src)
    subprocess.run(["patch", "--batch", "--fuzz=0", "main.js", str(HERE / (name + ".patch"))],
                   cwd=target, check=True)
    if (clone / "main.js").read_text() not in (src, (target / "main.js").read_text()):
        raise SystemExit(f"Local changes found in {clone}. Refusing to overwrite them.")
    meta["focusable"] = True
    (target / "mod.json").write_text(json.dumps(meta, indent=2) + "\n")
    shutil.copyfile(HERE.parent / "keyboard.js", target / "keyboard.js")
    return clone, target


def install(home):
    layout = home / "layouts/amber-phosphor.json"
    tree = json.loads(layout.read_text())
    def nodes(parent):
        yield parent
        for child in parent.get("children", []):
            yield from nodes(child)
    by_id = {node.get("id"): node for node in nodes(tree)}
    with tempfile.TemporaryDirectory() as tmp:
        pairs = [prepare(home, Path(tmp), name) for name in SOURCES]
        for name in SOURCES:
            content = by_id[name]["content"]
            if content.get("mod") not in (name, name + "-keyboard"):
                raise SystemExit(f"Custom {name} panel in {layout}. No changes made.")
            content["mod"] = name + "-keyboard"
        backup = Path(tempfile.mkdtemp(prefix="keyboard-backup-", dir=home.parent))
        shutil.copy2(layout, backup)
        for clone, target in pairs:
            shutil.copytree(clone, backup / clone.name)
            for filename in ("keyboard.js", "main.js", "mod.json"):
                shutil.copyfile(target / filename, clone / filename)
        temp = layout.with_suffix(".tmp-keyboard")
        temp.write_text(json.dumps(tree, indent=2, ensure_ascii=False) + "\n")
        temp.replace(layout)
        print(f"Installed keyboard panels. Backup in {backup}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("home", type=Path, help="Herdr app configuration folder containing both clones")
    install(parser.parse_args().home)
