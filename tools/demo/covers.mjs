// Draws the gallery covers (preview.png) from the real screenshots taken by shoot.ps1.
// usage: node covers.mjs SHOTS_DIR ICONS_DIR [OUT_DIR]   Needs playwright-core (PLAYWRIGHT=path) and JetBrains Mono.
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";

const [shots, icons, out] = process.argv.slice(2);
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright-core");
const uri = (f, type) => `data:${type};base64,${readFileSync(f).toString("base64")}`;
const shot = Object.fromEntries(["full", "memex", "plan-quotas", "plan-quotas-side", "agent-family", "project-logos", "pane-plus", "open-outside", "toolbar", "system-load"].map(n => [n, uri(join(shots, `${n}.png`), "image/png")]));
// Real windows showing made-up files.
for (const n of ["code", "photo"]) shot[n] = uri(join(repo, "tools/demo/windows", `${n}.png`), "image/png");
const logo = n => existsSync(join(icons, `${n}.svg`)) ? uri(join(icons, `${n}.svg`), "image/svg+xml") : null;
const AGENTS = ["claude", "codex", "antigravity", "kimi"];

// A card: screenshot, crop [x, y, w, h] on a 2000x1250 screenshot, then left, top, width on the 1600x1000 cover.
const COVERS = {
  "herdr-app": { kind: "Herdr layout", title: ["Amber", "Phosphor"], line: "A warm, glowing workspace that shows which agent needs you.", foot: "Works with any agent in Herdr",
    cards: [["full", [0, 0, 2000, 1250], 700, 100, 850], ["full", [0, 0, 418, 359], 672, 520, 400], ["full", [0, 413, 418, 616], 1128, 330, 400]] },
  "packages/agent-family": { kind: "Herdr mod", title: ["Agent", "Family"], line: "Every agent, and the helpers it runs, in one live list.", foot: "Works with any agent in Herdr",
    cards: [["agent-family", [1086, 52, 862, 220], 1010, 760, 520], ["agent-family", [56, 56, 826, 860], 740, 90, 640], ["agent-family", [936, 52, 97, 262], 1420, 150, 130]] },
  "packages/project-logos": { kind: "Herdr mod", title: ["Project", "Logos"], line: "Find projects by their own logo, with branch and sync at a glance.",
    cards: [["project-logos", [1086, 120, 862, 560], 880, 450, 640], ["project-logos", [56, 56, 826, 400], 700, 140, 760], ["project-logos", [936, 60, 97, 388], 1420, 420, 130]] },
  "packages/pane-plus": { kind: "Herdr mod", title: ["Pane", "Plus"], line: "Know the agent, folder, branch and status of every pane.", foot: "Works with any agent in Herdr",
    cards: [["pane-plus", [56, 56, 930, 690], 700, 90, 640], ["pane-plus", [1013, 56, 931, 520], 960, 350, 590], ["pane-plus", [1013, 638, 931, 384], 720, 640, 600]] },
  "packages/open-outside": { kind: "Herdr mod", title: ["Open", "Outside"], line: "Ctrl-click a file path. It opens in your own apps.", foot: "Images, code and whole projects",
    cards: [["open-outside", [56, 56, 894, 394], 690, 60, 850], ["photo", [12, 0, 1276, 998], 1126, 560, 414, 1300], ["code", [545, 394, 691, 540], 690, 560, 414, 1500]],
    // Arrows from each path to the window it opens.
    arrows: ["M1236 229H1440V540", "M896 418V540"], pills: [["Ctrl + click", 896, 478], ["Ctrl + click", 1440, 478]],
    labels: [["VS Code, line 23", 690, 900], ["Photos, full quality", 1126, 900]] },
  "packages/plan-quotas": { kind: "Herdr mod", title: ["Plan", "Quotas"], line: "Check your coding plan limits before you hit them.", foot: "Every agent, with a forecast",
    cards: [["plan-quotas", [38, 151, 951, 491], 690, 70, 650], ["plan-quotas", [1011, 151, 951, 365], 930, 390, 620], ["plan-quotas-side", [16, 1122, 520, 128], 760, 730, 480]] },
  "packages/system-load": { kind: "Herdr mod", title: ["System", "Load"], line: "See how hard your computer is working, right in the bottom bar.", foot: "CPU, GPU and RAM, live",
    cards: [["system-load", [1100, 57, 843, 936], 960, 50, 540], ["system-load", [395, 1127, 655, 70], 690, 740, 860]],
    arrows: ["M1400 732V660"], pills: [["Click", 1400, 688]],
    labels: [["<b>Bottom bar</b> live load at a glance", 690, 680]] },
  "packages/session-reader": { kind: "Herdr mod · unofficial", title: ["Session", "Reader"], line: "Search, read and resume your past agent chats.", note: "Needs Memex by nicosuave",
    cards: [["memex", [922, 82, 1078, 1030], 860, 80, 690], ["memex", [354, 142, 562, 774], 690, 330, 420], ["memex", [6, 90, 340, 312], 1240, 660, 300]] },
  "packages/toolbar": { kind: "Herdr mods", title: ["Tabs, Tools", "& Status"], line: "See what your agents do, open your tools, and know who needs you.", small: true, foot: "Works with any agent in Herdr",
    cards: [["toolbar", [14, 0, 1056, 96], 690, 148, 850],
      ["toolbar", [1250, 0, 520, 96], 690, 330, 380], ["toolbar", [1410, 126, 562, 335], 690, 412, 380],
      ["memex", [354, 142, 562, 320], 1140, 330, 400], ["plan-quotas", [38, 151, 951, 350], 1140, 584, 400],
      ["toolbar", [474, 1188, 712, 62], 690, 838, 850]],
    arrows: ["M1074 505H1124", "M1074 588H1100V658H1124"],
    labels: [["<b>Tabs</b> what each agent is doing", 690, 98], ["<b>Tools</b> past chats and limits, one click", 690, 280], ["<b>Status</b> who is working, who needs you", 690, 788]] },
};

const card = ([src, [x, y, w, h], left, top, width, natural = 2000], z) => {
  const k = width / w;
  return `<div class="card" style="left:${left}px;top:${top}px;width:${width}px;height:${h * k}px;z-index:${z + 2}">
    <img src="${shot[src]}" style="width:${natural * k}px;left:${-x * k}px;top:${-y * k}px"></div>`;
};
const html = c => `<!doctype html><style>
*{margin:0;box-sizing:border-box}
body{width:1600px;height:1000px;overflow:hidden;position:relative;background:#0f0e0c;font-family:"JetBrains Mono","JetBrainsMono Nerd Font",monospace;color:#e8dfd0}
.glow{position:absolute;inset:0;background:radial-gradient(900px 620px at 8% 45%,#3a2812 0,#0f0e0c00 70%)}
.beam{position:absolute;inset:0;clip-path:polygon(67% 0,100% 0,100% 100%,46% 100%);background:linear-gradient(200deg,#6b4718 0,#4a3012 38%,#2c1d0c 74%,#1a120a 100%)}
.edge{position:absolute;inset:0;clip-path:polygon(66.7% 0,67% 0,46% 100%,45.7% 100%);background:#c98f3c;opacity:.75}
.lines{position:absolute;inset:0;background:repeating-linear-gradient(0deg,#0000 0 3px,#00000038 3px 5px);z-index:1}
.vig{position:absolute;inset:0;background:radial-gradient(120% 120% at 50% 50%,#0000 62%,#000000a0 100%);z-index:1}
.text{position:absolute;left:84px;top:0;width:590px;height:100%;z-index:20;display:flex;flex-direction:column;justify-content:center}
.kind{position:absolute;top:84px;font-size:25px;color:#f0b254;border-left:9px solid #f0b254;padding-left:17px;line-height:34px;white-space:nowrap}
h1{font-size:${c.small ? 80 : 104}px;line-height:1.06;font-weight:800;letter-spacing:-.045em;color:#f7b955;text-shadow:0 0 2px #ffdf9c,0 0 26px #e5a445a8,0 0 70px #e5a44566;white-space:nowrap}
p{margin-top:34px;font-size:32px;line-height:1.42;color:#e8dfd0;max-width:540px;text-wrap:balance}
.note{margin-top:22px;font-size:22px;color:#b7a791}
.foot{position:absolute;bottom:84px}.foot div{font-size:24px;color:#b7a791}.logos{display:flex;gap:16px;margin-top:18px}.logos:empty{display:none}
.logos span{width:60px;height:60px;border-radius:15px;background:#27231e;border:1px solid #453d33;display:grid;place-items:center}
.logos img{width:34px;height:34px;object-fit:contain}
.card{position:absolute;overflow:hidden;border-radius:16px;background:#181613;box-shadow:0 0 0 1.5px #5a4a33,0 10px 22px #0009,0 30px 70px #000a}
.arrows{position:absolute;inset:0;z-index:15;overflow:visible}.arrows path{fill:none;stroke:#f0b254;stroke-width:4}.arrows marker path{fill:#f0b254;stroke:none}
.label{position:absolute;z-index:16;font-size:27px;color:#f3d9ac;white-space:nowrap}.label b{color:#f7b955;font-weight:800;margin-right:10px}
.pill{position:absolute;z-index:17;transform:translate(-50%,-50%);padding:7px 18px;border-radius:12px;background:#f0b254;color:#1a1206;font-size:24px;font-weight:700;white-space:nowrap}
.card img{position:absolute;max-width:none}
</style><div class="glow"></div><div class="beam"></div><div class="edge"></div><div class="lines"></div><div class="vig"></div>
<div class="text"><div class="kind">${c.kind}</div><h1>${c.title.map(t => t.replace("&", "&amp;")).join("<br>")}</h1><p>${c.line}</p>${c.note ? `<div class="note">${c.note}</div>` : ""}
<div class="foot"><div>${c.foot ?? ""}</div><section class="logos">${(c.logos ?? []).map(logo).filter(Boolean).map(l => `<span><img src="${l}"></span>`).join("")}</section></div></div>
${c.cards.map(card).join("")}
${c.arrows ? `<svg class="arrows" width="1600" height="1000"><marker id="m" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 10 5 0 10z"/></marker>${c.arrows.map(d => `<path d="${d}" marker-end="url(#m)"/>`).join("")}</svg>` : ""}
${(c.pills ?? []).map(([t, x, y]) => `<div class="pill" style="left:${x}px;top:${y}px">${t}</div>`).join("")}
${(c.labels ?? []).map(([t, x, y]) => `<div class="label" style="left:${x}px;top:${y}px">${t}</div>`).join("")}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.4 });
for (const [dir, c] of Object.entries(COVERS)) {
  await page.setContent(html(c)); await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  const dest = out ? join(out, dir.split("/").pop() + ".png") : join(repo, dir, "preview.png");
  mkdirSync(dirname(dest), { recursive: true });
  await page.screenshot({ path: dest });
  console.log(dest);
}
await browser.close();
