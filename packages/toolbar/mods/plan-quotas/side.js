// The sidebar box: up to three agents you used last, one bar each, and the most urgent forecast.
// The mod puts it in your layouts itself (syncLayouts), so no layout has to know about it.
// It is a block { "mod": "plan-quotas", "props": { "role": "side" } }. A click opens the tab.
import { div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, appHome, layout, layouts, panes, readTextFile, run, setShared, shared, spaces, writeTextFile } from "herdr";
import { bar, forecast, forecastsOn, levelColor } from "./quotas.js";

const SHOWN = 3;
export const BOX_HEIGHT = 75;

// On unless shared "plan-quotas.sidebar" is false (the tab's Sidebar button).
export const sidebarOn = () => shared("plan-quotas.sidebar") !== false;

export async function setSidebar(on) {
  setShared("plan-quotas.sidebar", on);
  return syncLayouts(on);
}

const isBox = (n) => n?.content?.mod === "plan-quotas";

/**
 * Adds the box to the sidebar of every layout you installed, or takes it out. A layout gets it
 * when it has a column with id "sidebar": above "sidebar-footer" if there is one, else at the end.
 * Herdr's own layouts are skipped: Herdr replaces them on every start.
 */
export async function syncLayouts(on) {
  const home = appHome();
  const shipped = new Set(Object.keys(JSON.parse((await readTextFile(`${home}/installed.json`)) ?? "{}"))
    .filter(k => k.startsWith("layout:")).map(k => k.slice(7)));
  for (const name of layouts()) {
    if (shipped.has(name)) continue;
    const path = `${home}/layouts/${name}.json`;
    try {
      const text = await readTextFile(path);
      const root = text && JSON.parse(text);
      const side = find(root, "sidebar");
      if (!Array.isArray(side?.children)) continue;
      const gone = side.children.filter(isBox).map(n => n.id);
      if (on && gone.length === 1 && side.children.find(isBox).size?.px === BOX_HEIGHT) continue;
      if (!on && !gone.length) continue;
      side.children = side.children.filter(n => !isBox(n));
      // An option that changed a removed box would now point at nothing, and Herdr refuses that.
      for (const [key, opt] of Object.entries(root.options ?? {})) {
        if (Object.values(opt.set ?? {}).some(patch => gone.some(id => id in patch))) delete root.options[key];
      }
      if (on) {
        const at = side.children.findIndex(n => n.id === "sidebar-footer");
        const box = { id: "plan-quotas", type: "block", content: { mod: "plan-quotas", props: { role: "side" } }, size: { px: BOX_HEIGHT } };
        side.children.splice(at < 0 ? side.children.length : at, 0, box);
      }
      await writeTextFile(path, JSON.stringify(root, null, 2) + "\n", text);
    } catch {
      // A layout that can't be read or changed keeps what it had.
    }
  }
}
const RANK = { bad: 0, warn: 1, ok: 2 };

function find(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// A folded sidebar is a rail of icons.
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

export function openTab() {
  const tabs = new Set((spaces().find(s => s.active)?.tabs ?? []).map(t => t.id));
  const open = panes().find(p => p.mod === "plan-quotas" && tabs.has(p.tab));
  if (open) run("pane.focus", { pane: open.pane });
  else run("tab.new", { name: "Plan Quotas", mod: "plan-quotas" });
}

// The agents you used last, newest first. Open agents go to the front, the one that changed
// most recently first. The list is kept (shared "plan-quotas.recent"), so it outlasts closed panes.
function recent() {
  const open = agents().filter(a => a.program?.key && !a.program.shell).sort((a, b) => b.seq - a.seq).map(a => a.program.key);
  const kept = shared("plan-quotas.recent") ?? [];
  const list = [...new Set([...open, ...kept])].slice(0, 12);
  if (list.join() !== kept.join()) setShared("plan-quotas.recent", list);
  return list;
}

// Each agent's tightest limit: one that runs out first, else the one with least left.
// Agents you used last come first; agents closest to a limit fill the rows left.
function tightest(providers, withForecast) {
  const rows = [];
  for (const p of providers) {
    let best = null;
    for (const w of p.windows ?? []) {
      const fc = withForecast ? forecast(w) : null;
      const rank = fc?.text ? RANK[fc.level] : 2;
      if (!best || rank < best.rank || (rank === best.rank && w.remaining < best.w.remaining)) best = { p, w, fc, rank };
    }
    if (best) rows.push(best);
  }
  rows.sort((a, b) => a.rank - b.rank || a.w.remaining - b.w.remaining);
  const order = recent();
  const used = order.map(key => rows.find(r => r.p.id === key)).filter(Boolean).slice(0, SHOWN);
  return [...used, ...rows.filter(r => !used.includes(r))].slice(0, SHOWN);
}

const icon = (p, t, size) => (p.tint ? svg(p.icon).size(size).flex_none().text_color(t.foreground) : image(p.icon).w(size).h(size).flex_none());
const short = (name) => name.replace(/ Code$/, "");

export function renderSide(state, t) {
  const box = v_flex().id("plan-quotas-side").size_full().cursor_pointer().on_click(() => openTab());
  const rows = tightest(state.data?.providers ?? [], forecastsOn());
  if (!rows.length) {
    const words = state.error ? "Plan limits: can't read" : state.loading || !state.data ? "Checking plan limits…" : "No plan limits to show";
    return box.px(14).justify_center().text_size(11).text_color(state.error ? t.ansi1 : t.dim).tooltip(state.error ?? "Open Plan Quotas").child(narrow() ? "" : words);
  }
  if (narrow()) {
    return box.items_center().justify_center().gap(1).tooltip("Open Plan Quotas")
      .children(rows.map(({ p, w, fc }) => v_flex().items_center()
        .child(icon(p, t, 12))
        .child(div().text_size(9.5).text_color(fc?.text ? levelColor(fc.level, t) : t.muted).child(`${Math.round(w.remaining)}%`))));
  }
  const urgent = rows.find(r => r.fc?.text && r.fc.level !== "ok");
  const line = !forecastsOn() ? null
    : urgent ? { text: `${short(urgent.p.name)} ${urgent.fc.text.replace(/ at this pace$/, "").replace(/^\w/, c => c.toLowerCase())}`, color: levelColor(urgent.fc.level, t) }
    : rows.some(r => r.fc?.text) ? { text: "All limits will last at this pace", color: t.dim } : null;
  return box.px(14).py(5).gap(2).justify_center().hover(s => s.bg(t.hover)).tooltip("Open Plan Quotas")
    .children(rows.map(({ p, w, fc }) => h_flex().h(15).gap(7).items_center()
      .child(icon(p, t, 12))
      .child(div().w(56).flex_none().truncate().text_size(11).text_color(t.foreground).child(short(p.name)))
      .child(div().flex_1().min_w(0).child(bar(w, t, 3, fc?.text ? fc : null)))
      .child(div().w(30).flex_none().text_right().text_size(10.5).text_color(t.muted).child(`${Math.round(w.remaining)}%`))))
    .when(Boolean(line), el => el.child(div().h(14).truncate().text_size(10).text_color(line.color).child(line.text)));
}
