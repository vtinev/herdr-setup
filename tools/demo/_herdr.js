// Stands in for "herdr" in the demo copies of the mods: sample data, and no command does anything.
import { theme, props, checking, home, settings, appHome, layoutOptions, window as realWindow } from "herdr";
export { theme, props, checking, home, settings, appHome, layoutOptions };
const A = (key, name) => ({ key, name, icon: `icons/${key}.svg`, tint: false, tile: null, color: null, shell: false, agent: true });
const claude = A("claude", "Claude Code"), codex = A("codex", "Codex"), agy = A("antigravity", "Antigravity"), kimi = A("kimi", "Kimi Code");
const DIR = "/home/sam/projects/";
const tab = (id, index, name, active, status) => ({ id, index, name, named: true, active, status, panes: 1, zoomed: false, settled: false, settled_at: null, changed_at: null, working_since: null });
const SPACES = [
  ["s1", "api-gateway", "feat/oauth", "working", [tab("t1", 1, "Refactor OAuth2 token store", true, "working"), tab("t2", 2, "Approve Redis migration?", false, "blocked"), tab("t5", 3, "Session Reader", false, null)]],
  ["s2", "web-dashboard", "staging", "done", [tab("t3", 1, "Audit color contrast", true, "done")]],
  ["s3", "mobile-app", "main", "idle", [tab("t4", 1, "Plan offline sync", true, "idle")]],
  ["s4", "docs-site", "main", null, []],
  ["s5", "cli-bench", "main", null, []],
].map(([id, name, branch, status, tabs], i) => ({ id, index: i + 1, name, named: true, folder: DIR + name, machine: null, branch, active: i === 0, status, tabs }));
export const spaces = () => SPACES;
export const machines = () => [{ name: null, layout: "ready" }];
const AGENTS = [["t1", "s1", claude, "working", "Refactor OAuth2 token store", 6], ["t2", "s1", codex, "blocked", "Approve Redis migration?", 1], ["t3", "s2", agy, "done", "Audit color contrast", 12], ["t4", "s3", kimi, "idle", "Plan offline sync", 48]]
  .map(([t, s, program, status, title, mins], i) => ({ address: "a" + t, pane: "p" + t, space: s, space_name: SPACES.find(x => x.id === s).name, tab: t, tab_index: 1, tab_name: title, status, app: program.key, program, title, pane_name: null, seq: 9 - i, pinned: false, focused: i === 0, mins }));
export const agents = () => AGENTS;
export const terminals = () => [];
export const focused = () => ({ space: "s1", tab: "t1", pane: "pt1", terminal: "at1", shown: null, agent: "at1", cwd: DIR + "api-gateway" });
const PANES = AGENTS.map((a, i) => { const s = SPACES.find(x => x.id === a.space); return { pane: a.pane, terminal: a.address, tab: a.tab, title: a.title, name: null, cwd: s.folder, branch: s.branch, status: a.status, app: a.app, program: a.program, focused: i === 0, zoomed: false, movable: true, scroll: { total: 400, offset: 120, len: 40, from_bottom: i === 0 ? 240 : 0 } }; })
  .concat([{ pane: "pm", terminal: null, mod: "memex", tab: "t5", title: "Session Reader", name: null, focused: false, zoomed: false }]);
export const panes = () => PANES;
export const layout = () => ({ id: "root", children: [{ id: "sidebar", size: { px: props()?.rail ? 44 : 320 } }] });
export const window = () => ({ ...(realWindow() ?? {}), platform: "windows", titlebar: "none", buttons: !props()?.plain, maximized: false, fullscreen: false, active: true, visible: true });
export const keys = () => [{ section: "global", keys: "ctrl-shift-p", action: "app.palette" }, { section: "global", keys: "ctrl-shift-m", action: "status-plus.memex" }, { section: "global", keys: "ctrl-shift-u", action: "status-plus.quotas" }];
const FAV = { "api-gateway": "gateway", "web-dashboard": "dashboard", "mobile-app": "mobile", "docs-site": "docs" };
export const favicon = async folder => { const f = FAV[folder.split("/").pop()]; return f ? `favicons/${f}.svg` : null; };
const SHARED = { "agents-plus.activeSubs": 3, "agents.sort": "grouped", "space.colors": { s1: "ansi6", s2: "ansi5", s3: "ansi3", s4: "ansi4", s5: "ansi2" },
  "space.avatars": Object.fromEntries(SPACES.map(s => [s.id, { path: FAV[s.name] ? `favicons/${FAV[s.name]}.svg` : null, glyph: s.name[0].toUpperCase() }])) };
export const shared = k => SHARED[k];
// The demo never edits layouts or files.
// Made-up System Load readings, so the demo doesn't show the real machine.
const wave = (n, base, amp, seed) => Array.from({ length: n }, (_, i) => Math.round(Math.max(1, Math.min(99, base + amp * Math.sin(i / 4 + seed) + amp * 0.6 * Math.sin(i / 1.7 + seed * 2))) * 10) / 10);
const LOAD = () => ({ at: Date.now(), every: 2,
  cpu: { name: "AMD Ryzen 7 7800X3D 8-Core Processor", cores: 8, threads: 16, load: 23, mhz: 4850, perCore: wave(16, 22, 14, 1) },
  ram: { used: 26.4 * 2 ** 30, total: 64 * 2 ** 30, committed: 35.2 * 2 ** 30, commitLimit: 81 * 2 ** 30 },
  gpu: { name: "NVIDIA GeForce RTX 4090", load: 41, memUsed: 9.8 * 2 ** 30, memTotal: 24 * 2 ** 30, temp: 54, power: 182, powerLimit: 450 },
  history: { cpu: wave(60, 20, 9, 0.3), gpu: wave(60, 38, 16, 2.1), ram: wave(60, 41, 1.5, 4) } });
export const layouts = () => [], writeTextFile = async () => null;
export const readTextFile = async (path) => (/herdr-system-load.now\.json$/.test(path) ? JSON.stringify(LOAD()) : null);
export const run = () => null, setShared = () => null, setAgentOrder = () => null, notify = () => null, openOverlay = () => null, closeOverlay = () => null;
export const nextCommand = () => new Promise(() => {});
export const watchFolder = () => new Promise(() => {});
const out = v => ({ code: 0, stdout: typeof v === "string" ? v : JSON.stringify(v), stderr: "" });
export const hc = async () => out({ machines: [] });
const ago = m => new Date(Date.now() - m * 60000).toISOString(), soon = h => Date.now() / 1000 + h * 3600;
const sess = (id, source, project, mins, label, n) => ({ session_id: id, source, project, last_at: ago(mins), label, message_count: n, resume_cmd: "demo", resume_cwd: "~/projects/" + project });
const SESSIONS = [sess("1", "claude", "api-gateway", 18, "Make refresh-token rotation safe against replay", 42), sess("2", "codex", "api-gateway", 95, "Review the Redis migration before it runs", 27), sess("3", "antigravity", "web-dashboard", 300, "Audit color contrast on the settings page", 34), sess("4", "kimi", "mobile-app", 1600, "Plan offline sync for the notes screen", 19), sess("5", "claude", "docs-site", 3100, "Rewrite the getting started guide", 56), sess("6", "codex", "cli-bench", 4600, "Find out why cold start got slower", 23), sess("7", "claude", "web-dashboard", 7300, "Retry queued requests after a 401", 31)];
const TURNS = [{ role: "user", text: "Track refresh-token families, so a replayed token signs out that whole family. Allow a 5 second grace window for network retries." },
  { role: "assistant", text: "## Plan\n\n- Store each token family in Redis under `rt:family:{id}`.\n- Reuse the same child token for retries within **5 seconds**.\n- Revoke the family when an older token comes back.\n\n```ts\nexport async function rotate(jti: string, familyId: string) {\n  const state = await redis.evalsha(ROTATE_SHA, 1, familyId, jti);\n  if (state.status === \"REPLAY\") {\n    await revokeFamily(familyId);\n    throw new TokenReplayError(familyId);\n  }\n  return issueChildPair(familyId, state.generation + 1);\n}\n```" },
  { role: "user", text: "Looks right. Add tests for the grace window." }];
const win = (label, used, h, minutes = null) => ({ label, used, remaining: 100 - used, resets_at: soon(h), minutes });
const prov = (id, name, plan, windows, stats, note, tint = false) => ({ id, name, icon: `icons/${id}.svg`, tint, plan, windows, stats, note, error: null });
const st = (label, value) => ({ label, value });
export async function exec(cmd, args = [], opts = {}) {
  const all = args.join(" ");
  if (all.includes('"providers"')) return out({ ts: Math.floor(Date.now() / 1000), providers: [
    prov("claude", "Claude Code", "Max", [win("5-Hour Window", 22, 3.3, 300), win("7-Day Window", 36, 105, 10080), win("7-Day Opus", 72, 105, 10080)], [], null),
    prov("codex", "Codex", "Pro", [win("5-Hour Window", 12, 4.7, 300), win("7-Day Window", 88, 62, 10080)], [], null),
    prov("copilot", "Copilot", "Individual", [win("Premium requests", 41, 300), win("Chat", 8, 300)], [], null, true),
    prov("antigravity", "Antigravity", null, [win("Gemini 7-Day", 24, 109, 10080), win("Gemini 5-Hour", 18, 2.2, 300)], [], null),
    prov("grok", "Grok", null, [win("Credits", 33, 90)], [], null, true),
    prov("opencode", "OpenCode", null, [], [st("24h Tokens", "418,920"), st("7d Tokens", "2,104,550"), st("7d Cost", "$3.12")], "Counted on this machine. OpenCode limits depend on the provider you use in it.", true)] });
  if (all.includes("subagents")) return out([
    { id: "1", engine: "claude", cwd: DIR + "api-gateway", title: "Security reviewer", model: "sonnet", action: "Read: auth/rotation.ts", status: "working", mtime: 2 },
    { id: "2", engine: "claude", cwd: DIR + "api-gateway", title: "Test writer", model: "haiku", action: "Bash: npm test rotation", status: "working", mtime: 1 },
    { id: "3", engine: "antigravity", cwd: DIR + "web-dashboard", title: "Contrast checker", model: "flash", action: "view_file: theme/colors.css", status: "working", mtime: 1 }]);
  if (cmd === "git") { const s = SPACES.find(x => x.folder === opts.cwd);
    if (all.includes("show-toplevel")) return out(opts.cwd + "\n");
    if (all.includes("git-common-dir")) return out(opts.cwd + "/.git\n");
    if (all.includes("symbolic-ref")) return out(`refs/heads/${s?.branch}\n`);
    return out({ "api-gateway": "2\t0", "web-dashboard": "0\t1" }[s?.name] ?? "0\t0"); }
  if (args.includes("projects")) return out(SPACES.map((s, i) => ({ project: s.name, session_count: [48, 63, 22, 17, 9][i] })));
  if (args.includes("sessions")) return out(SESSIONS);
  if (args.includes("session")) return out(TURNS);
  return { code: 1, stdout: "", stderr: "" };
}
