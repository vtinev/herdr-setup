#!/usr/bin/env python3
"""Build a throwaway Herdr profile that shows the real mods with sample data.
usage: build.py REAL_HOME DEMO_HOME"""
import json, re, shutil, sys
from pathlib import Path
here = Path(__file__).resolve().parent
repo, real, demo = here.parent.parent, Path(sys.argv[1]), Path(sys.argv[2])
if demo.resolve() == real.resolve() or (demo.exists() and not (demo / ".demo").exists()):
    sys.exit("refusing: DEMO_HOME is not an earlier demo profile")
shutil.rmtree(demo, ignore_errors=True)
demo.mkdir(parents=True); (demo / ".demo").touch()
shutil.copytree(here / "favicons", demo / "favicons")
shutil.copytree(repo / "herdr-app/themes", demo / "themes")
for f in ("installed.json", "seen.json", "update-notes.json"):
    if (real / f).exists(): shutil.copy2(real / f, demo / f)
for d in ("frame", "icons"): shutil.copytree(real / d, demo / d)
(demo / "mods").mkdir()
for d in (real / "mods").iterdir():
    if d.name in ("workspace-chrome", "files", "changes", "pane", "menu", "new-menu", "picker", "workspace-status"): shutil.copytree(d, demo / "mods" / d.name)
shutil.copytree(here / "mods/demo-term", demo / "mods/demo-term")
for src in (repo / "herdr-app/mods").iterdir():
    dst = demo / "mods" / src.name
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns("*.d.ts", "jsconfig.json"))
    shutil.copy2(here / "_herdr.js", dst / "_herdr.js")
    for js in dst.glob("*.js"):
        if js.name == "_herdr.js": continue
        js.write_text(re.sub(r'from "herdr"', 'from "./_herdr.js"', js.read_text()))
(demo / "mods/project-logos/favicon.js").write_text('export { favicon as resolveProjectFavicon } from "./_herdr.js";\n')
p = demo / "mods/agent-family/main.js"; s = p.read_text()
old = "return a.since ?? this.changed[a.address]?.at ?? 0;"; assert old in s
p.write_text(s.replace(old, "return Date.now() - a.mins * 60000;"))
block = lambda i, mod, size=None, **props: {"id": i, "type": "block", "content": {"mod": mod, **({"props": props} if props else {})}, **({"size": size} if size else {})}
px = lambda n: {"px": n}
col = lambda i, kids, size=None, **k: {"id": i, "type": "column", "children": kids, **({"size": size} if size else {}), **k}
row = lambda i, kids, size=None, **k: {"id": i, "type": "row", "children": kids, **({"size": size} if size else {}), **k}
pane = lambda i, p, size=None: col(i, [block(i + "h", "pane-plus", px(30), pane=p), block(i + "t", "demo-term", which=p)], size)
side = lambda w: col("sidebar", [block("br", "project-logos", px(44), part="brand"), block("sp", "project-logos", px(215)), block("ag", "agent-family")], px(w))
L = {
    "memex": [block("m", "memex")],
    "plan-quotas": [block("q", "plan-quotas")],
    "plan-quotas-side": [row("r", [col("sidebar", [block("ag", "agent-family"), block("qs", "plan-quotas", px(58), role="side")], px(268), background="chrome"), pane("x", "pt1")])],
    "agent-family": [row("r", [block("a", "agent-family", px(380)), block("b", "agent-family", px(44), rail=True), col("c", [block("s", "agent-family", px(112), sortMenu=True), pane("x", "pt1")])], padding=24, gap=24)],
    "project-logos": [row("r", [block("a", "project-logos", px(380)), block("b", "project-logos", px(44), rail=True), pane("x", "pt1")], padding=24, gap=24)],
    "pane-plus": [row("r", [pane("x", "pt1"), col("c", [pane("y", "pt2"), pane("z", "pt3")], gap=12)], padding=24, gap=12)],
    "open-outside": [row("r", [col("x", [block("xh", "pane-plus", px(30), pane="pt1"), block("xt", "demo-term", which="oo1")]), col("c", [block("m", "open-outside", px(166), pane="pt1"), col("y", [block("yh", "pane-plus", px(30), pane="pt2"), block("yt", "demo-term", which="oo2")])], px(400), gap=24)], padding=24, gap=24)],
    "toolbar": [block("t", "tabs-plus", px(42)), row("r", [pane("x", "pt1"), block("m", "tools-menu", px(240))], padding=12, gap=12), block("s", "status-plus", px(28))],
    "system-load": [row("r", [col("w", [pane("x", "pt1"), row("sr", [block("st", "status-plus"), block("sl", "system-load", px(300))], px(28))]), col("pop", [block("d", "system-load", px(400), details=True)], px(360))], padding=24, gap=24)],
    "full": [row("r", [side(268), col("w", [block("t", "tabs-plus", px(42)), row("b", [pane("x", "pt1"), col("c", [pane("y", "pt2"), pane("z", "pt3")], gap=8)], padding=8, gap=8), block("s", "status-plus", px(28))])])],
}
(demo / "layouts").mkdir()
for name, kids in L.items():
    lay = {"id": "root", "theme": "amber-phosphor", "type": "column", "background": "canvas", "titlebar": "none", "resizable": False, "children": kids}
    # The full window is the Amber Phosphor cover, so it shows the layout's glow.
    if name == "full": lay["options"] = {"phosphor_glow": {"kind": "switch", "label": "Phosphor glow", "default": True, "set": {"on": {"root": {"background": "canvas"}}}}}
    (demo / f"layouts/demo-{name}.json").write_text(json.dumps(lay))
(demo / "settings.json").write_text(json.dumps({"zoom": 1.2, "sounds": {"enabled": False}, "font": "Consolas", "ui_font": "Segoe UI", "telemetry": False, "appearance": "dark", "theme": "amber-phosphor"}))
(demo / "shared.json").write_text(json.dumps({"layout": "demo-full", "workspace.panels": [], "frame.welcomed": True}))
(demo / "window.json").write_text(json.dumps({"state": "windowed", "bounds": [60, 60, 1280, 800]}))
